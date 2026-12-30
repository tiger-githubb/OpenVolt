import { detailedReportPageSchema } from "@openvolt/core/admin";
import { zoneStatusListSchema } from "@openvolt/core/api";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { countRowsRead } from "./count-rows-read";
import { type Browser, openBrowser, signIn, simulateGithub } from "./sign-in";

const NOW = Date.parse("2026-06-01T12:00:00Z");
const PHONE_CODE = "a1b2c3d4-0000-4000-8000-000000000001";

let maintainer: Browser;

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  simulateGithub();
  maintainer = openBrowser();
  await signIn(maintainer);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

type StoredReport = {
  zoneId?: string;
  minutesAgo?: number;
  delayMinutes?: number;
  consideration?: string;
  phoneCode?: string | null;
};

/** Ajoute des signalements, du premier au dernier reçu. */
async function store(...stored: StoredReport[]) {
  const insert = env.DB.prepare(
    `INSERT INTO reports
      (zone_id, answer, observed_at, received_at, consideration, phone_code)
      VALUES (?, 'outage', ?, ?, ?, ?)`,
  );
  await env.DB.batch(
    stored.map((report) => {
      const receivedAt = NOW - (report.minutesAgo ?? 0) * 60_000;
      return insert.bind(
        report.zoneId ?? "z044",
        receivedAt - (report.delayMinutes ?? 0) * 60_000,
        receivedAt,
        report.consideration ?? "counted",
        report.phoneCode === undefined ? PHONE_CODE : report.phoneCode,
      );
    }),
  );
}

async function readPage(query = "") {
  const response = await maintainer.visit(`/v1/admin/reports${query}`);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.text();
  expect(body).not.toContain(PHONE_CODE);
  return detailedReportPageSchema.parse(JSON.parse(body));
}

describe("GET /v1/admin/reports", () => {
  it("renvoie les signalements du dernier reçu au plus ancien, avec leur prise en compte", async () => {
    await store(
      { minutesAgo: 30, consideration: "replaced" },
      { minutesAgo: 20, delayMinutes: 180, consideration: "late" },
      { minutesAgo: 10, zoneId: "z001" },
    );
    const { reports, nextBefore } = await readPage();

    expect(
      reports.map(({ zoneId, consideration }) => [zoneId, consideration]),
    ).toEqual([
      ["z001", "counted"],
      ["z044", "late"],
      ["z044", "replaced"],
    ]);
    expect(reports[1]).toMatchObject({
      answer: "outage",
      observedAt: "2026-06-01T08:40:00.000Z",
      receivedAt: "2026-06-01T11:40:00.000Z",
    });
    expect(nextBefore).toBeNull();
  });

  it("raccourcit le code du téléphone, et accepte un code effacé", async () => {
    await store({ phoneCode: null }, {});
    const { reports } = await readPage();

    expect(reports.map(({ shortPhoneCode }) => shortPhoneCode)).toEqual([
      "a1b2c3",
      null,
    ]);
  });

  it("donne la suite page par page, même si un signalement arrive entre-temps", async () => {
    await store(
      ...Array.from({ length: 45 }, (_, index) => ({ minutesAgo: 45 - index })),
    );
    const first = await readPage();
    await store({});
    const second = await readPage(`?before=${first.nextBefore}`);
    const third = await readPage(`?before=${second.nextBefore}`);

    expect([first, second, third].map((page) => page.reports.length)).toEqual([
      20, 20, 5,
    ]);
    expect(third.nextBefore).toBeNull();
    const ids = [first, second, third].flatMap((page) =>
      page.reports.map(({ id }) => id),
    );
    expect(new Set(ids).size).toBe(45);
  });

  it("ne lit que la page demandée, pas tout l'historique", async () => {
    await store(...Array.from({ length: 300 }, () => ({})));
    const { nextBefore } = await readPage();

    for (const query of ["", `?before=${nextBefore}`]) {
      expect(await countRowsRead(() => readPage(query))).toBeLessThan(30);
    }
  });

  it("refuse une page mal désignée", async () => {
    for (const before of ["abc", "-1", "1.5", "", "1e3", "1;DROP"]) {
      const response = await maintainer.visit(
        `/v1/admin/reports?before=${encodeURIComponent(before)}`,
      );
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { code: "invalid_request" },
      });
    }
  });
});

describe("GET /v1/admin/zones/status", () => {
  it("renvoie l'état des zones à l'instant, sans le cache public", async () => {
    const readZone = async () => {
      const response = await maintainer.visit("/v1/admin/zones/status");
      expect(response.headers.get("cache-control")).toBe("no-store");
      const { zones } = zoneStatusListSchema.parse(await response.json());
      return zones.find(({ id }) => id === "z044");
    };
    expect(await readZone()).toMatchObject({ state: "no_information" });

    await store({});
    expect(await readZone()).toMatchObject({
      state: "outage_unconfirmed",
      outage: { count: 1 },
    });
  });
});
