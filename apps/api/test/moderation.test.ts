import { detailedReportPageSchema } from "@openvolt/core/admin";
import {
  errorSchema,
  reportReceiptSchema,
  type ReportSubmission,
  zoneStatusListSchema,
} from "@openvolt/core/api";
import { exports } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  type Browser,
  CONFIGURATION,
  openBrowser,
  ORIGIN,
  signIn,
  simulateGithub,
} from "./sign-in";

const ZONE_ID = "z044";
const SUSPENSION_PATH = "/v1/admin/suspension";
const MINUTE_MILLISECONDS = 60_000;

let maintainer: Browser;

beforeEach(async () => {
  vi.useFakeTimers({
    now: new Date("2026-06-01T12:00:00Z"),
    toFake: ["Date"],
  });
  simulateGithub();
  maintainer = openBrowser();
  await signIn(maintainer);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Le temps passe : deux réponses n'ont pas la même heure. */
const advanceMinute = () => vi.setSystemTime(Date.now() + MINUTE_MILLISECONDS);

const post = (values: Partial<ReportSubmission>) =>
  openBrowser().visit("/v1/reports", {
    method: "POST",
    body: JSON.stringify({
      submissionId: crypto.randomUUID(),
      zoneId: ZONE_ID,
      answer: "outage",
      ageSeconds: 0,
      phoneCode: crypto.randomUUID(),
      ...values,
    }),
  });

async function send(values: Partial<ReportSubmission> = {}) {
  const response = await post(values);
  expect(response.status).toBe(201);
  const { zone } = reportReceiptSchema.parse(await response.json());
  advanceMinute();
  return zone;
}

/** Du dernier reçu au plus ancien. */
async function readReports() {
  const response = await maintainer.visit("/v1/admin/reports");
  return detailedReportPageSchema.parse(await response.json()).reports;
}

async function findLastReportId() {
  const [last] = await readReports();
  return last?.id ?? 0;
}

const describeVisibility = (id: number | string) =>
  `/v1/admin/reports/${id}/visibility`;

type Action = { path: string; body: unknown };

function act(
  { path, body }: Action,
  browser = maintainer,
  headers: Record<string, string> = { "sec-fetch-site": "same-origin" },
) {
  return browser.visit(path, {
    method: "PUT",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Agit, puis renvoie l'état annoncé par la réponse. */
async function actAndRead(action: Action) {
  const response = await act(action);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const { areReportsSuspended, zones } = zoneStatusListSchema.parse(
    await response.json(),
  );
  return { areReportsSuspended, zone: zones.find(({ id }) => id === ZONE_ID) };
}

const setHidden = (id: number, isHidden: boolean) =>
  actAndRead({ path: describeVisibility(id), body: { isHidden } });

const setSuspended = (areReportsSuspended: boolean) =>
  actAndRead({ path: SUSPENSION_PATH, body: { areReportsSuspended } });

async function expectRefusal(
  response: Response,
  [status, code]: readonly [number, string],
) {
  expect(response.status).toBe(status);
  const { error } = errorSchema.parse(await response.json());
  expect(error.code).toBe(code);
}

describe("PUT /v1/admin/reports/:id/visibility", () => {
  it("retire un signalement de l'état de sa zone, puis le rétablit", async () => {
    await send();
    await send();
    await send();
    const id = await findLastReportId();

    expect((await setHidden(id, true)).zone).toMatchObject({
      state: "outage_unconfirmed",
      outage: { count: 2, lastObservedAt: "2026-06-01T12:01:00.000Z" },
    });
    expect((await readReports()).map(({ isHidden }) => isHidden)).toEqual([
      true,
      false,
      false,
    ]);

    expect((await setHidden(id, false)).zone).toMatchObject({
      state: "outage_likely",
      outage: { count: 3 },
    });
    expect((await readReports()).some(({ isHidden }) => isHidden)).toBe(false);
  });

  it("peut être répété sans effet de plus", async () => {
    await send();
    const id = await findLastReportId();

    for (const isHidden of [true, true, false, false]) {
      const { zone } = await setHidden(id, isHidden);
      expect(zone?.outage.count).toBe(isHidden ? 0 : 1);
    }
  });

  it("ne rappelle plus un signalement masqué", async () => {
    await send({ answer: "power", ageSeconds: 5 * 3600 });
    await send({ ageSeconds: 4 * 3600 });
    const { zone } = await setHidden(await findLastReportId(), true);

    expect(zone).toMatchObject({
      state: "no_information",
      lastReport: { answer: "power" },
    });
  });

  it("ne fait pas réapparaître l'erreur corrigée quand la correction est masquée", async () => {
    const phoneCode = crypto.randomUUID();
    const mistake = crypto.randomUUID();
    await send({ phoneCode, submissionId: mistake });
    await send({ phoneCode, answer: "power", replacesSubmissionId: mistake });
    const { zone } = await setHidden(await findLastReportId(), true);

    expect(zone).toMatchObject({ state: "no_information", lastReport: null });
  });

  it("ne rend pas « compté » un signalement remplacé ou tardif", async () => {
    const phoneCode = crypto.randomUUID();
    const mistake = crypto.randomUUID();
    await send({ ageSeconds: 3 * 3600 });
    await send({ phoneCode, submissionId: mistake });
    await send({ phoneCode, answer: "power", replacesSubmissionId: mistake });
    const [, replaced, late] = await readReports();

    for (const report of [replaced, late]) {
      await setHidden(report?.id ?? 0, true);
      const { zone } = await setHidden(report?.id ?? 0, false);
      expect(zone).toMatchObject({ outage: { count: 0 }, power: { count: 1 } });
    }
    expect(
      (await readReports()).map(({ consideration }) => consideration),
    ).toEqual(["counted", "replaced", "late"]);
  });

  it("refuse un signalement inconnu ou mal désigné", async () => {
    const body = { isHidden: true };
    await expectRefusal(await act({ path: describeVisibility(999), body }), [
      404,
      "unknown_report",
    ]);
    for (const id of ["abc", "-1", "1.5", "1e3"]) {
      await expectRefusal(await act({ path: describeVisibility(id), body }), [
        400,
        "invalid_request",
      ]);
    }
  });
});

describe("PUT /v1/admin/suspension", () => {
  it("refuse tout nouveau signalement, garde la carte, puis reprend", async () => {
    await send();

    expect(await setSuspended(true)).toMatchObject({
      areReportsSuspended: true,
      zone: { outage: { count: 1 } },
    });
    await expectRefusal(await post({}), [503, "reports_suspended"]);
    const publicStatuses = await exports.default.fetch(
      `${ORIGIN}/v1/zones/status`,
    );
    expect(publicStatuses.status).toBe(200);
    expect(await publicStatuses.json()).toMatchObject({
      areReportsSuspended: true,
    });

    expect((await setSuspended(false)).areReportsSuspended).toBe(false);
    expect((await send()).outage.count).toBe(2);
  });

  it("applique l'état demandé, même par deux mainteneurs à la fois", async () => {
    const colleague = openBrowser();
    await signIn(colleague, 41);
    const action = {
      path: SUSPENSION_PATH,
      body: { areReportsSuspended: true },
    };
    const responses = await Promise.all([act(action), act(action, colleague)]);

    expect(responses.map(({ status }) => status)).toEqual([200, 200]);
    await expectRefusal(await post({}), [503, "reports_suspended"]);
  });
});

describe.each([
  ["masquer", describeVisibility, { isHidden: true }],
  ["suspendre", () => SUSPENSION_PATH, { areReportsSuspended: true }],
])("accès pour %s", (_name, describePath, body) => {
  let action: Action;

  /** Le signalement compte toujours, et un autre est accepté. */
  const expectNoEffect = async () => {
    expect((await send()).outage.count).toBe(2);
  };

  beforeEach(async () => {
    await send();
    action = { path: describePath(await findLastReportId()), body };
  });

  it("refuse une personne sans session", async () => {
    const response = await act(action, openBrowser());
    await expectRefusal(response, [401, "unauthorized"]);
    await expectNoEffect();
  });

  it("refuse une personne absente de la liste", async () => {
    const stranger = openBrowser();
    await signIn(stranger);
    const settings = { ...CONFIGURATION, MAINTAINER_GITHUB_IDS: "41" };
    const response = await stranger.visit(
      action.path,
      {
        method: "PUT",
        headers: { "sec-fetch-site": "same-origin" },
        body: JSON.stringify(body),
      },
      settings,
    );
    await expectRefusal(response, [403, "forbidden"]);
    await expectNoEffect();
  });

  it("refuse une requête venue d'un autre site", async () => {
    const elsewhere: Record<string, string>[] = [
      { origin: "https://pirate.test" },
      { origin: ORIGIN, "sec-fetch-site": "cross-site" },
      { "sec-fetch-site": "same-site" },
      { origin: "null" },
      {},
    ];
    for (const headers of elsewhere) {
      const response = await act(action, maintainer, headers);
      await expectRefusal(response, [403, "forbidden"]);
    }
    await expectNoEffect();
  });

  it("refuse un contenu invalide", async () => {
    const [field = ""] = Object.keys(body);
    const invalid = ["", "{", {}, { [field]: "true" }, { [field]: null }];
    for (const content of invalid) {
      const response = await act({ ...action, body: content });
      await expectRefusal(response, [400, "invalid_request"]);
    }
    const tooLong = { ...body, padding: "a".repeat(3000) };
    await expectRefusal(await act({ ...action, body: tooLong }), [
      400,
      "invalid_request",
    ]);
    await expectNoEffect();
  });
});
