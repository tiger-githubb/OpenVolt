import {
  openingReceiptSchema,
  openingRefusalSchema,
  type OpeningRequest,
} from "@openvolt/core/api";
import { env, exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NOW = new Date("2026-06-01T12:00:00.000Z");
const BLITTA = "p01";
const KOZAH = "p12";

const postBody = (body: string) =>
  exports.default.fetch("https://ezo.test/v1/opening-requests", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "cf-connecting-ip": "192.0.2.44",
    },
    body,
  });

/** Une demande fictive, d'un nouveau téléphone sauf indication. */
const send = (values: Partial<OpeningRequest> = {}) =>
  postBody(
    JSON.stringify({
      prefectureId: BLITTA,
      phoneCode: crypto.randomUUID(),
      ...values,
    }),
  );

async function readReceipt(response: Response) {
  expect(response.status).toBe(201);
  return openingReceiptSchema.parse(await response.json());
}

async function readRefusal(response: Response) {
  const { error } = openingRefusalSchema.parse(await response.json());
  return [response.status, error.code];
}

/** Lu dans la base : l'API n'expose pas encore les demandes. */
async function readRequests() {
  const { results } = await env.DB.prepare(
    "SELECT * FROM opening_requests ORDER BY rowid",
  ).all();
  return results;
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("POST /v1/opening-requests", () => {
  it("n'enregistre que la préfecture, la date et le code du téléphone", async () => {
    const phoneCode = crypto.randomUUID();
    const receipt = await readReceipt(await send({ phoneCode }));

    expect(receipt).toEqual({ prefectureId: BLITTA });
    expect(await readRequests()).toEqual([
      {
        prefecture_id: BLITTA,
        requested_at: NOW.getTime(),
        phone_code: phoneCode,
      },
    ]);
  });

  it("compte une seule fois un téléphone par préfecture, même en envoi simultané", async () => {
    const phoneCode = crypto.randomUUID();
    const responses = await Promise.all(
      Array.from({ length: 8 }, () => send({ phoneCode })),
    );
    vi.setSystemTime(NOW.getTime() + 60_000);
    responses.push(await send({ phoneCode }));

    for (const response of responses) {
      expect(await readReceipt(response)).toEqual({ prefectureId: BLITTA });
    }
    expect(await readRequests()).toMatchObject([
      { prefecture_id: BLITTA, requested_at: NOW.getTime() },
    ]);
  });

  it("compte chaque téléphone et chaque préfecture", async () => {
    const phoneCode = crypto.randomUUID();
    await readReceipt(await send({ phoneCode }));
    await readReceipt(await send({ phoneCode, prefectureId: KOZAH }));
    await readReceipt(await send());

    expect(await readRequests()).toMatchObject([
      { prefecture_id: BLITTA },
      { prefecture_id: KOZAH },
      { prefecture_id: BLITTA },
    ]);
  });

  it("garde les demandes comptées quand leurs codes sont effacés", async () => {
    await send();
    await send();
    await env.DB.prepare("UPDATE opening_requests SET phone_code = NULL").run();

    expect(await readRequests()).toHaveLength(2);
  });

  it.each([
    ["une préfecture inconnue", "p99"],
    ["une zone locale", "z044"],
  ])("refuse %s", async (_, prefectureId) => {
    expect(await readRefusal(await send({ prefectureId }))).toEqual([
      404,
      "unknown_prefecture",
    ]);
    expect(await readRequests()).toEqual([]);
  });

  it("refuse une préfecture déjà ouverte, et accepte une préfecture verrouillée", async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO zone_statuses VALUES ('p01', 'open')"),
      env.DB.prepare("INSERT INTO zone_statuses VALUES ('p12', 'locked')"),
    ]);

    expect(await readRefusal(await send())).toEqual([409, "prefecture_open"]);
    await readReceipt(await send({ prefectureId: KOZAH }));
    expect(await readRequests()).toMatchObject([{ prefecture_id: KOZAH }]);
  });

  it("accepte le reste d'une préfecture dont certaines zones sont ouvertes", async () => {
    await readReceipt(await send({ prefectureId: "p18" }));
  });

  it.each([
    ["illisible", "{"],
    ["sans code de téléphone", JSON.stringify({ prefectureId: BLITTA })],
    [
      "avec un code qui n'est pas aléatoire",
      JSON.stringify({ prefectureId: BLITTA, phoneCode: "90 00 00 00" }),
    ],
    ["trop longue", JSON.stringify({ prefectureId: "p".repeat(3000) })],
  ])("refuse une demande %s", async (_, body) => {
    expect(await readRefusal(await postBody(body))).toEqual([
      400,
      "invalid_request",
    ]);
    expect(await readRequests()).toEqual([]);
  });

  it("ne journalise rien de la demande quand la base échoue", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(env.DB, "prepare").mockImplementation(() => {
      throw new Error("panne");
    });
    const phoneCode = crypto.randomUUID();
    const response = await send({ phoneCode });
    const logged = JSON.stringify(log.mock.calls);
    vi.restoreAllMocks();

    expect(response.status).toBe(500);
    expect(logged).not.toContain(phoneCode);
    expect(logged).not.toContain("192.0.2.44");
  });
});
