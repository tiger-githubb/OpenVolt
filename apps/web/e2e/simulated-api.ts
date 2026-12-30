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

/** Plus tard dans la visite, à l'heure du serveur simulé. */
export const minutesLater = (minutes: number) => minutesAgo(-minutes);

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
  calculatedAt?: string;
  /** Après `calculatedAt` si la réponse vient du cache. */
  sentAt?: string;
};

/** Toutes les zones ouvertes, muettes sauf celles qui sont décrites. */
export function buildStatusList(
  described: SimulatedStatuses,
  settings: SimulatedSettings = {},
): ZoneStatusList {
  const {
    lockedIds = [],
    areReportsSuspended = false,
    calculatedAt = CALCULATED_AT,
    sentAt = calculatedAt,
  } = settings;
  return {
    calculatedAt,
    sentAt,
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
  calculatedAt = CALCULATED_AT,
) {
  return route.fulfill({
    status: 201,
    json: { calculatedAt, zone: { ...SILENT_STATUS, ...zone } },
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
export async function openWithHomeZone(
  page: Page,
  zoneId: string,
  address = "/",
) {
  await page.addInitScript((id) => {
    localStorage.setItem("ezo.home-zone", id);
  }, zoneId);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(address);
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
