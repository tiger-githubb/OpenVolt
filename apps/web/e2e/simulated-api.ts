import {
  type ReportSubmission,
  reportSubmissionSchema,
  type ZoneStatus,
  type ZoneStatusList,
} from "@openvolt/core/api";
import { zones } from "@openvolt/core/zones";
import { type Page, type Route, test as base } from "@playwright/test";

/** L'heure du serveur simulé. Celle du téléphone de test est différente. */
const CALCULATED_AT = "2026-06-01T12:00:00.000Z";

export function minutesAgo(minutes: number) {
  return new Date(Date.parse(CALCULATED_AT) - minutes * 60_000).toISOString();
}

const NO_ANSWER = { count: 0, lastObservedAt: null };

const SILENT_STATUS: Omit<ZoneStatus, "id"> = {
  state: "no_information",
  shade: null,
  isPartial: false,
  isReturnToConfirm: false,
  outage: NO_ANSWER,
  power: NO_ANSWER,
  lastReport: null,
};

export type SimulatedStatuses = Record<string, Partial<ZoneStatus>>;

type SimulatedSettings = {
  lockedIds?: string[];
  areReportsSuspended?: boolean;
};

/** Toutes les zones ouvertes, muettes sauf celles qui sont décrites. */
export function buildStatusList(
  described: SimulatedStatuses,
  { lockedIds = [], areReportsSuspended = false }: SimulatedSettings = {},
): ZoneStatusList {
  return {
    calculatedAt: CALCULATED_AT,
    areReportsSuspended,
    zones: zones
      .filter(({ id, kind }) => kind === "local" && !lockedIds.includes(id))
      .map(({ id }) => ({ id, ...SILENT_STATUS, ...described[id] })),
  };
}

export async function simulateStatuses(
  page: Page,
  described: SimulatedStatuses,
  settings: SimulatedSettings = {},
) {
  await page.route("**/v1/zones/status", (route) =>
    route.fulfill({ json: buildStatusList(described, settings) }),
  );
}

/** Accepte un signalement, avec le nouvel état de sa zone. */
export function acceptReport(
  route: Route,
  zone: Partial<ZoneStatus> & { id: string },
) {
  return route.fulfill({
    status: 201,
    json: { calculatedAt: CALCULATED_AT, zone: { ...SILENT_STATUS, ...zone } },
  });
}

/** Répond aux signalements et garde ce que le téléphone a envoyé. */
export async function simulateReports(
  page: Page,
  answer: (route: Route, submission: ReportSubmission) => Promise<void>,
) {
  const received: ReportSubmission[] = [];
  await page.route("**/v1/reports", async (route) => {
    const submission = reportSubmissionSchema.parse(
      route.request().postDataJSON(),
    );
    received.push(submission);
    await answer(route, submission);
  });
  return received;
}

/** Ouvre Ezo comme une personne qui a déjà défini sa zone. */
export async function openWithHomeZone(page: Page, zoneId: string) {
  await page.addInitScript((id) => {
    localStorage.setItem("ezo.home-zone", id);
  }, zoneId);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
}

/** Chaque parcours part d'une API simulée, où personne n'a encore répondu. */
export const test = base.extend<{ silentApi: undefined }>({
  silentApi: [
    async ({ page }, use) => {
      await simulateStatuses(page, {});
      await use(undefined);
    },
    { auto: true },
  ],
});
