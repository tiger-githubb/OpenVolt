import { zoneStatusListSchema } from "@openvolt/core/api";
import { env, exports } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import notePower from "../operations/note-lome-power.sql?raw";
import { reports, settings } from "../src/database/schema";
import { countRowsRead } from "./count-rows-read";

const NOW = new Date("2026-06-01T12:00:00.000Z");
const STATUS_URL = "https://ezo.test/v1/zones/status";

const database = drizzle(env.DB);
let phoneNumber = 0;

function minutesAgo(minutes: number) {
  return new Date(NOW.getTime() - minutes * 60_000);
}

type FictionalReport = Partial<typeof reports.$inferInsert> & { age: number };

/** Ajoute un signalement fictif, d'un nouveau téléphone sauf indication. */
async function addReport({ age, ...values }: FictionalReport) {
  phoneNumber += 1;
  await database.insert(reports).values({
    zoneId: "z044",
    answer: "outage",
    observedAt: minutesAgo(age),
    receivedAt: minutesAgo(age),
    consideration: "counted",
    phoneCode: `telephone-fictif-${phoneNumber}`,
    ...values,
  });
}

const readResponse = (url = STATUS_URL) => exports.default.fetch(url);

async function readStatuses() {
  const response = await readResponse();
  expect(response.status).toBe(200);
  return zoneStatusListSchema.parse(await response.json());
}

async function readZone(id = "z044") {
  return (await readStatuses()).zones.find((zone) => zone.id === id);
}

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  await caches.default.delete(STATUS_URL);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GET /v1/zones/status", () => {
  it("décrit l'état d'une zone avec ses deux groupes", async () => {
    for (const age of [6, 10, 20, 30]) {
      await addReport({ age });
    }
    await addReport({ age: 3, answer: "power" });

    expect(await readStatuses()).toMatchObject({
      calculatedAt: "2026-06-01T12:00:00.000Z",
      areReportsSuspended: false,
    });
    expect(await readZone()).toEqual({
      id: "z044",
      state: "outage_likely",
      shade: 1,
      isPartial: false,
      isReturnToConfirm: true,
      outage: { count: 4, lastObservedAt: "2026-06-01T11:54:00.000Z" },
      power: { count: 1, lastObservedAt: "2026-06-01T11:57:00.000Z" },
      lastReport: { answer: "power", observedAt: "2026-06-01T11:57:00.000Z" },
      teamPowerAt: null,
    });
  });

  it("garde le courant noté par l'équipe à part des réponses", async () => {
    await env.DB.prepare(notePower).run();
    const { zones } = await readStatuses();
    const noted = zones.filter(({ teamPowerAt }) => teamPowerAt !== null);
    expect(noted).toHaveLength(90);
    expect(noted.some(({ id }) => id === "z077" || id >= "z093")).toBe(false);
    expect(await readZone()).toMatchObject({
      state: "no_information",
      power: { count: 0 },
      lastReport: null,
    });
  });

  it("ne renvoie que les zones ouvertes", async () => {
    await env.DB.prepare(
      "UPDATE zone_statuses SET status = 'locked' WHERE zone_id = 'z044'",
    ).run();
    await addReport({ age: 5 });
    const { zones } = await readStatuses();

    expect(zones).toHaveLength(106);
    expect(zones.some(({ id }) => id === "z044" || id.startsWith("p"))).toBe(
      false,
    );
  });

  it("ne mélange pas les zones", async () => {
    await addReport({ age: 5, phoneCode: "telephone-fictif" });
    await addReport({ age: 4, zoneId: "z045", phoneCode: "telephone-fictif" });

    expect(await readZone("z044")).toMatchObject({ outage: { count: 1 } });
    expect(await readZone("z045")).toMatchObject({ outage: { count: 1 } });
  });

  it("distingue une zone sans participants d'une zone sans réponse récente", async () => {
    await addReport({ age: 300 });
    await addReport({ age: 400, answer: "power" });

    expect(await readZone("z044")).toMatchObject({
      state: "no_information",
      shade: null,
      outage: { count: 0, lastObservedAt: null },
      lastReport: { answer: "outage", observedAt: "2026-06-01T07:00:00.000Z" },
    });
    expect(await readZone("z045")).toMatchObject({
      state: "no_information",
      lastReport: null,
    });
  });

  it("à heure égale, rappelle l'absence de courant", async () => {
    await addReport({ age: 300 });
    await addReport({ age: 300, answer: "power" });

    expect((await readZone())?.lastReport?.answer).toBe("outage");
  });

  it("ignore un signalement masqué, partout", async () => {
    await addReport({ age: 5, hiddenAt: NOW });

    expect(await readZone()).toMatchObject({
      state: "no_information",
      lastReport: null,
    });
  });

  it("ignore un signalement remplacé par une correction", async () => {
    await addReport({ age: 5, consideration: "replaced", phoneCode: "a" });
    await addReport({ age: 6, answer: "power", phoneCode: "a" });

    expect(await readZone()).toMatchObject({
      state: "power_unconfirmed",
      lastReport: { answer: "power" },
    });
  });

  it("un signalement arrivé trop tard ne sert qu'au rappel", async () => {
    await addReport({ age: 180, receivedAt: NOW, consideration: "late" });

    expect(await readZone()).toMatchObject({
      state: "no_information",
      lastReport: { answer: "outage", observedAt: "2026-06-01T09:00:00.000Z" },
    });
  });

  it("rappelle un signalement dont le code de téléphone est effacé", async () => {
    await addReport({ age: 40_000, phoneCode: null });

    expect((await readZone())?.lastReport?.answer).toBe("outage");
  });

  it("indique que les signalements sont suspendus", async () => {
    await database
      .insert(settings)
      .values({ id: 1, areReportsSuspended: true });

    expect((await readStatuses()).areReportsSuspended).toBe(true);
  });

  it("ne révèle jamais un code de téléphone, ni dans la réponse ni dans le journal", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await addReport({ age: 5, phoneCode: "code-secret-fictif" });
    expect(await (await readResponse()).text()).not.toContain("code-secret");

    // Une date illisible fait échouer le calcul avec ce signalement en main.
    await caches.default.delete(STATUS_URL);
    await env.DB.prepare("UPDATE reports SET observed_at = 9e99").run();
    const response = await readResponse();
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("code-secret");
    expect(log.mock.calls).toEqual([["Erreur non gérée", "RangeError"]]);
  });

  it("garde l'état 60 secondes, sans que le navigateur le garde aussi", async () => {
    const first = await readResponse();
    expect(first.headers.get("cache-control")).toBe("no-store");
    await first.json();
    await addReport({ age: 5 });

    // Un paramètre ajouté ne contourne pas le cache.
    const second = await readResponse(`${STATUS_URL}?essai=1`);
    expect(second.headers.get("cache-control")).toBe("no-store");
    const { zones } = zoneStatusListSchema.parse(await second.json());
    expect(zones.every(({ state }) => state === "no_information")).toBe(true);
  });

  it("donne son heure à chaque réponse, pour que l'ancienneté compte le cache", async () => {
    expect(await readStatuses()).toMatchObject({
      calculatedAt: "2026-06-01T12:00:00.000Z",
      sentAt: "2026-06-01T12:00:00.000Z",
    });

    vi.setSystemTime(new Date("2026-06-01T12:00:45.000Z"));
    expect(await readStatuses()).toMatchObject({
      calculatedAt: "2026-06-01T12:00:00.000Z",
      sentAt: "2026-06-01T12:00:45.000Z",
    });
  });

  it("reste juste sans cache", async () => {
    vi.spyOn(caches.default, "match").mockResolvedValue(undefined);
    expect(await readZone()).toMatchObject({ state: "no_information" });
    await addReport({ age: 5 });
    await addReport({ age: 6, zoneId: "z045", answer: "power" });

    expect(await readZone("z044")).toMatchObject({
      state: "outage_unconfirmed",
    });
    expect(await readZone("z045")).toMatchObject({
      state: "power_unconfirmed",
    });
  });

  it("ne relit pas tout l'historique, qui grandit sans limite", async () => {
    await env.DB.prepare(
      `INSERT INTO reports (zone_id, answer, observed_at, received_at, consideration)
       WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5000)
       SELECT 'z044', 'outage', i, i, 'counted' FROM n`,
    ).run();
    const rowsRead = await countRowsRead(readStatuses);

    expect(rowsRead).toBeGreaterThan(0);
    expect(rowsRead).toBeLessThan(1000);
  });
});
