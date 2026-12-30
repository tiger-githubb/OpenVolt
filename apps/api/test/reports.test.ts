import {
  reportReceiptSchema,
  reportRefusalSchema,
  type ReportSubmission,
  zoneStatusListSchema,
} from "@openvolt/core/api";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { countRowsRead } from "./count-rows-read";

const NOW = new Date("2026-06-01T12:00:00.000Z");
const REPORTS_URL = "https://ezo.test/v1/reports";
const STATUS_URL = "https://ezo.test/v1/zones/status";
const HOUR_SECONDS = 3600;

/** Un envoi fictif, d'un nouveau téléphone sauf indication. */
function buildSubmission(
  values: Partial<ReportSubmission> = {},
): ReportSubmission {
  return {
    submissionId: crypto.randomUUID(),
    zoneId: "z044",
    answer: "outage",
    ageSeconds: 0,
    phoneCode: crypto.randomUUID(),
    ...values,
  };
}

const postBody = (body: string) =>
  exports.default.fetch(REPORTS_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "cf-connecting-ip": "192.0.2.44",
    },
    body,
  });

const post = (submission: unknown) => postBody(JSON.stringify(submission));

async function readReceipt(response: Response) {
  expect(response.status).toBe(201);
  return reportReceiptSchema.parse(await response.json());
}

const send = async (values: Partial<ReportSubmission> = {}) =>
  readReceipt(await post(buildSubmission(values)));

async function expectRefusal(
  response: Response,
  [status, code]: readonly [number, string],
) {
  expect(response.status).toBe(status);
  const { error } = reportRefusalSchema.parse(await response.json());
  expect(error.code).toBe(code);
}

async function readPublicZone(id = "z044") {
  await caches.default.delete(STATUS_URL);
  const response = await exports.default.fetch(STATUS_URL);
  const { zones } = zoneStatusListSchema.parse(await response.json());
  return zones.find((zone) => zone.id === id);
}

/** Lu dans la base : l'historique détaillé n'est pas encore exposé par l'API. */
async function readHistory() {
  const { results } = await env.DB.prepare(
    "SELECT answer, consideration FROM reports ORDER BY id",
  ).all();
  return results;
}

function advance({ minutes }: { minutes: number }) {
  vi.setSystemTime(Date.now() + minutes * 60_000);
}

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  await caches.default.delete(STATUS_URL);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("POST /v1/reports", () => {
  it("date le nouvel état d'après l'enregistrement, pas avant", async () => {
    // Un état lu juste avant l'enregistrement ignore cette réponse : il doit
    // porter une heure plus ancienne, pour que le téléphone l'écarte.
    const batch = env.DB.batch.bind(env.DB);
    vi.spyOn(env.DB, "batch").mockImplementation(
      async <T>(statements: D1PreparedStatement[]) => {
        const results = await batch<T>(statements);
        vi.setSystemTime(new Date("2026-06-01T12:00:02.000Z"));
        return results;
      },
    );

    expect((await send()).calculatedAt).toBe("2026-06-01T12:00:02.000Z");
  });

  it("renvoie aussitôt le nouvel état de la zone, sans attendre le cache", async () => {
    await (await exports.default.fetch(STATUS_URL)).json();
    await send();
    await send({ ageSeconds: 600 });
    const receipt = await send({ ageSeconds: 360 });

    expect(receipt).toEqual({
      calculatedAt: "2026-06-01T12:00:00.000Z",
      zone: {
        id: "z044",
        state: "outage_likely",
        shade: 1,
        isPartial: false,
        isReturnToConfirm: false,
        outage: { count: 3, lastObservedAt: "2026-06-01T12:00:00.000Z" },
        power: { count: 0, lastObservedAt: null },
        lastReport: {
          answer: "outage",
          observedAt: "2026-06-01T12:00:00.000Z",
        },
      },
    });
    expect(await readPublicZone()).toEqual(receipt.zone);
  });

  it("calcule la seule zone concernée", async () => {
    await send({ zoneId: "z045" });

    expect((await send()).zone).toMatchObject({
      id: "z044",
      outage: { count: 1 },
    });
  });

  it("un retour signalé ne rajeunit pas la coupure", async () => {
    await send({ ageSeconds: 1200 });
    await send({ ageSeconds: 1200 });
    await send({ ageSeconds: 1200 });

    expect((await send({ answer: "power" })).zone).toMatchObject({
      state: "outage_likely",
      isReturnToConfirm: true,
      outage: { count: 3, lastObservedAt: "2026-06-01T11:40:00.000Z" },
    });
  });

  it("une nouvelle réponse du même téléphone prend la place de l'ancienne", async () => {
    const phoneCode = crypto.randomUUID();
    await send({ phoneCode });
    advance({ minutes: 10 });

    expect((await send({ phoneCode, answer: "power" })).zone).toMatchObject({
      state: "power_unconfirmed",
      outage: { count: 0 },
      power: { count: 1 },
    });
  });

  it("une réponse arrivée en retard ne remplace pas une plus récente du même téléphone", async () => {
    const phoneCode = crypto.randomUUID();
    await send({ phoneCode, answer: "power" });

    expect((await send({ phoneCode, ageSeconds: 1800 })).zone).toMatchObject({
      state: "power_unconfirmed",
      outage: { count: 0 },
      power: { count: 1 },
    });
  });

  it("un signalement observé il y a plus de 2 heures ne change pas la carte", async () => {
    const { zone } = await send({ ageSeconds: 2 * HOUR_SECONDS + 1 });

    expect(zone).toMatchObject({
      state: "no_information",
      lastReport: { answer: "outage", observedAt: "2026-06-01T09:59:59.000Z" },
    });
    expect(await readHistory()).toEqual([
      { answer: "outage", consideration: "late" },
    ]);
  });
});

describe("Envoi répété", () => {
  it("ne compte qu'une fois et reçoit la même réponse", async () => {
    const submission = buildSubmission();
    const first = await readReceipt(await post(submission));
    const second = await readReceipt(await post(submission));

    expect(second).toEqual(first);
    expect(await readHistory()).toHaveLength(1);
  });

  it("ne compte qu'une fois quand les envois arrivent ensemble", async () => {
    const submission = buildSubmission();
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => post(submission)),
    );
    const receipts = await Promise.all(responses.map(readReceipt));

    expect(new Set(receipts.map((item) => JSON.stringify(item))).size).toBe(1);
    expect(receipts[0]?.zone.outage.count).toBe(1);
    expect(await readHistory()).toHaveLength(1);
  });

  it("garde l'heure du premier envoi reçu", async () => {
    const submission = buildSubmission();
    await post(submission);
    advance({ minutes: 5 });
    const response = await post({ ...submission, ageSeconds: 310 });

    expect((await readReceipt(response)).zone.outage).toEqual({
      count: 1,
      lastObservedAt: "2026-06-01T12:00:00.000Z",
    });
  });

  it("reste accepté si les signalements ont été suspendus entre-temps", async () => {
    const submission = buildSubmission();
    await post(submission);
    await env.DB.prepare("INSERT INTO settings VALUES (1, 1)").run();

    await readReceipt(await post(submission));
  });

  it.each([
    { zoneId: "z045" },
    { answer: "power" },
    { phoneCode: crypto.randomUUID() },
  ] as const)(
    "refuse un identifiant déjà pris pour un autre contenu : %o",
    async (change) => {
      const submission = buildSubmission();
      await post(submission);

      await expectRefusal(await post({ ...submission, ...change }), [
        400,
        "invalid_request",
      ]);
      expect(await readHistory()).toHaveLength(1);
    },
  );
});

describe("Correction", () => {
  it("remplace la réponse précédente, qui reste dans l'historique", async () => {
    const wrong = buildSubmission();
    await post(wrong);
    advance({ minutes: 1 });
    const { zone } = await send({
      phoneCode: wrong.phoneCode,
      answer: "power",
      replacesSubmissionId: wrong.submissionId,
    });

    expect(zone).toMatchObject({
      state: "power_unconfirmed",
      outage: { count: 0 },
      power: { count: 1 },
    });
    expect(await readHistory()).toEqual([
      { answer: "outage", consideration: "replaced" },
      { answer: "power", consideration: "counted" },
    ]);
  });

  it("répétée, ne compte qu'une fois", async () => {
    const wrong = buildSubmission();
    await post(wrong);
    const correction = buildSubmission({
      phoneCode: wrong.phoneCode,
      answer: "power",
      replacesSubmissionId: wrong.submissionId,
    });
    await Promise.all([post(correction), post(correction)]);

    expect(await readHistory()).toEqual([
      { answer: "outage", consideration: "replaced" },
      { answer: "power", consideration: "counted" },
    ]);
  });

  describe("d'une réponse déjà corrigée, quand le téléphone ne l'a pas su", () => {
    const first = buildSubmission();
    const buildCorrection = (values: Partial<ReportSubmission> = {}) =>
      buildSubmission({
        phoneCode: first.phoneCode,
        answer: "power",
        replacesSubmissionId: first.submissionId,
        ...values,
      });

    it("remplace la correction précédente", async () => {
      await post(first);
      await post(buildCorrection());
      const { zone } = await send(buildCorrection({ answer: "outage" }));

      expect(zone).toMatchObject({ outage: { count: 1 }, power: { count: 0 } });
      expect(await readHistory()).toEqual([
        { answer: "outage", consideration: "replaced" },
        { answer: "power", consideration: "replaced" },
        { answer: "outage", consideration: "counted" },
      ]);
    });

    it("n'en garde qu'une quand les corrections arrivent ensemble", async () => {
      await post(first);
      await Promise.all(
        Array.from({ length: 4 }, () => post(buildCorrection())),
      );

      const history = await readHistory();
      expect(history.map(({ consideration }) => consideration)).toEqual([
        "replaced",
        "replaced",
        "replaced",
        "replaced",
        "counted",
      ]);
    });

    it("ne change rien quand une correction dépassée est envoyée à nouveau", async () => {
      const lost = buildCorrection();
      const latest = buildCorrection({ answer: "outage" });
      for (const submission of [first, lost, latest, lost, latest]) {
        await readReceipt(await post(submission));
      }

      expect(await readHistory()).toEqual([
        { answer: "outage", consideration: "replaced" },
        { answer: "power", consideration: "replaced" },
        { answer: "outage", consideration: "counted" },
      ]);
    });

    it("ne remplace pas une correction plus récente quand elle arrive après elle", async () => {
      await post(first);
      advance({ minutes: 10 });
      await post(buildCorrection({ answer: "outage" }));
      advance({ minutes: 5 });
      const delayed = buildCorrection({ ageSeconds: 10 * 60 });
      const { zone } = await send(delayed);

      expect(zone).toMatchObject({ outage: { count: 1 }, power: { count: 0 } });
      expect(await readHistory()).toEqual([
        { answer: "outage", consideration: "replaced" },
        { answer: "outage", consideration: "counted" },
        { answer: "power", consideration: "replaced" },
      ]);

      // Un nouvel essai n'y change rien, et la suivante corrige la bonne.
      await post(delayed);
      await post(buildCorrection());
      expect(await readHistory()).toEqual([
        { answer: "outage", consideration: "replaced" },
        { answer: "outage", consideration: "replaced" },
        { answer: "power", consideration: "replaced" },
        { answer: "power", consideration: "counted" },
      ]);
    });

    it("ne change pas la carte quand elle arrive plus de 2 heures après", async () => {
      await post(first);
      advance({ minutes: 100 });
      await post(buildCorrection({ answer: "outage" }));
      advance({ minutes: 60 });
      const { zone } = await send(
        buildCorrection({ ageSeconds: 2.5 * HOUR_SECONDS }),
      );

      expect(zone).toMatchObject({ outage: { count: 1 }, power: { count: 0 } });
    });

    it("est refusée une fois les liens effacés", async () => {
      await post(first);
      await post(buildCorrection());
      await env.DB.prepare(
        "UPDATE reports SET phone_code = NULL, submission_id = NULL, replaces_id = NULL",
      ).run();

      await expectRefusal(await post(buildCorrection()), [
        409,
        "invalid_replacement",
      ]);
      expect(await readHistory()).toEqual([
        { answer: "outage", consideration: "replaced" },
        { answer: "power", consideration: "counted" },
      ]);
    });
  });

  it.each([
    {
      name: "d'un autre téléphone",
      change: { phoneCode: crypto.randomUUID() },
    },
    { name: "d'une autre zone", change: { zoneId: "z045" } },
    {
      name: "inconnue",
      change: { replacesSubmissionId: crypto.randomUUID() },
    },
  ])("refuse de corriger une réponse $name", async ({ change }) => {
    const other = buildSubmission();
    await post(other);
    const response = await post(
      buildSubmission({
        phoneCode: other.phoneCode,
        answer: "power",
        replacesSubmissionId: other.submissionId,
        ...change,
      }),
    );

    await expectRefusal(response, [409, "invalid_replacement"]);
    expect(await readHistory()).toEqual([
      { answer: "outage", consideration: "counted" },
    ]);
  });
});

describe("Refus", () => {
  it.each([
    { name: "illisible", body: "{" },
    { name: "vide", body: "" },
    { name: "sans zone", body: JSON.stringify({ answer: "outage" }) },
    {
      name: "avec une réponse inconnue",
      body: JSON.stringify({ ...buildSubmission(), answer: "maybe" }),
    },
    {
      name: "avec un code de téléphone qui n'est pas aléatoire",
      body: JSON.stringify({ ...buildSubmission(), phoneCode: "+22800000000" }),
    },
    {
      name: "trop grande",
      body: JSON.stringify({ ...buildSubmission(), extra: "x".repeat(5000) }),
    },
  ])("refuse une requête $name", async ({ body }) => {
    await expectRefusal(await postBody(body), [400, "invalid_request"]);
  });

  it("refuse une zone inconnue", async () => {
    const response = await post(buildSubmission({ zoneId: "z999" }));
    await expectRefusal(response, [404, "unknown_zone"]);
  });

  it("refuse une zone verrouillée, ou absente de la base", async () => {
    await env.DB.prepare(
      "UPDATE zone_statuses SET status = 'locked' WHERE zone_id = 'z044'",
    ).run();

    for (const zoneId of ["z044", "p01"]) {
      const response = await post(buildSubmission({ zoneId }));
      await expectRefusal(response, [409, "zone_locked"]);
    }
  });

  it.each([-1, 24 * HOUR_SECONDS + 1])(
    "refuse une ancienneté de %i secondes",
    async (ageSeconds) => {
      const response = await post(buildSubmission({ ageSeconds }));
      await expectRefusal(response, [400, "invalid_age"]);
    },
  );

  it("refuse tout signalement pendant une suspension", async () => {
    await env.DB.prepare("INSERT INTO settings VALUES (1, 1)").run();

    await expectRefusal(await post(buildSubmission()), [
      503,
      "reports_suspended",
    ]);
    expect(await readHistory()).toEqual([]);
  });
});

describe("Limite de 3 zones par heure", () => {
  const limitReached = [429, "zone_limit_reached"] as const;

  it("refuse une quatrième zone, mais pas une nouvelle réponse dans les trois premières", async () => {
    const phoneCode = crypto.randomUUID();
    for (const zoneId of ["z041", "z042", "z043", "z041"]) {
      await send({ phoneCode, zoneId });
    }

    const fourth = buildSubmission({ phoneCode, zoneId: "z044" });
    await expectRefusal(await post(fourth), limitReached);
    await send({ phoneCode, zoneId: "z042" });
    await send({ zoneId: "z044" });
  });

  it("se compte à la réception, et se libère après une heure", async () => {
    const phoneCode = crypto.randomUUID();
    for (const zoneId of ["z041", "z042", "z043"]) {
      await send({ phoneCode, zoneId, ageSeconds: 5 * HOUR_SECONDS });
    }
    advance({ minutes: 59 });
    const fourth = buildSubmission({ phoneCode, zoneId: "z044" });
    await expectRefusal(await post(fourth), limitReached);

    advance({ minutes: 1 });
    await readReceipt(await post(fourth));
  });

  it("tient quand les envois arrivent ensemble", async () => {
    const phoneCode = crypto.randomUUID();
    const responses = await Promise.all(
      ["z041", "z042", "z043", "z044", "z045", "z046"].map((zoneId) =>
        post(buildSubmission({ phoneCode, zoneId })),
      ),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([
      201, 201, 201, 429, 429, 429,
    ]);
    expect(await readHistory()).toHaveLength(3);
  });
});

describe("Vie privée et quota", () => {
  it("ne journalise ni la requête, ni le code du téléphone, ni l'adresse IP", async () => {
    const methods = ["debug", "info", "log", "warn", "error"] as const;
    const spies = methods.map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );
    const submission = buildSubmission();
    await post(submission);
    await post({ ...submission, answer: "power" });
    await postBody("{");
    // La base échoue avec le signalement en main.
    await env.DB.prepare("ALTER TABLE reports RENAME TO hidden_reports").run();
    const failure = await post(buildSubmission());
    await env.DB.prepare("ALTER TABLE hidden_reports RENAME TO reports").run();

    expect(failure.status).toBe(500);
    expect(await failure.json()).toEqual({
      error: { code: "internal_error", message: "Erreur interne" },
    });
    // Seulement le type de l'erreur.
    expect(spies.flatMap((spy) => spy.mock.calls)).toEqual([
      ["Erreur non gérée", expect.stringMatching(/^\w*Error$/)],
    ]);
  });

  it("n'enregistre pas l'adresse IP et ne renvoie pas le code du téléphone", async () => {
    const submission = buildSubmission();
    const response = await post(submission);
    expect(await response.text()).not.toContain(submission.phoneCode);

    const { results } = await env.DB.prepare("SELECT * FROM reports").all();
    expect(JSON.stringify(results)).not.toContain("192.0.2.44");
  });

  it("ne relit pas tout l'historique, qui grandit sans limite", async () => {
    await env.DB.prepare(
      `INSERT INTO reports (zone_id, answer, observed_at, received_at, consideration, phone_code)
       WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5000)
       SELECT 'z044', 'outage', i, i, 'counted', 'telephone-' || i FROM n`,
    ).run();
    const report = buildSubmission();
    const correction = buildSubmission({
      phoneCode: report.phoneCode,
      replacesSubmissionId: report.submissionId,
    });

    for (const submission of [report, correction]) {
      const rowsRead = await countRowsRead(() => send(submission));
      expect(rowsRead).toBeGreaterThan(0);
      expect(rowsRead).toBeLessThan(50);
    }
  });
});
