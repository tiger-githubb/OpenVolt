import type { ZoneStatus, ZoneStatusList } from "@openvolt/core/api";
import { zones } from "@openvolt/core/zones";
import { type Page, test as base } from "@playwright/test";

/** L'heure du serveur simulé. Celle du téléphone de test est différente. */
const CALCULATED_AT = "2026-06-01T12:00:00.000Z";

export function minutesAgo(minutes: number) {
  return new Date(Date.parse(CALCULATED_AT) - minutes * 60_000).toISOString();
}

const NO_ANSWER = { count: 0, lastObservedAt: null };

export const SILENT_STATUS: Omit<ZoneStatus, "id"> = {
  state: "no_information",
  shade: null,
  isPartial: false,
  isReturnToConfirm: false,
  outage: NO_ANSWER,
  power: NO_ANSWER,
  lastReport: null,
};

export type SimulatedStatuses = Record<string, Partial<ZoneStatus>>;

/** Toutes les zones ouvertes, muettes sauf celles qui sont décrites. */
function buildStatusList(
  described: SimulatedStatuses,
  lockedIds: string[],
): ZoneStatusList {
  return {
    calculatedAt: CALCULATED_AT,
    reportsSuspended: false,
    zones: zones
      .filter(({ id, kind }) => kind === "local" && !lockedIds.includes(id))
      .map(({ id }) => ({ id, ...SILENT_STATUS, ...described[id] })),
  };
}

export async function simulateStatuses(
  page: Page,
  described: SimulatedStatuses,
  lockedIds: string[] = [],
) {
  await page.route("**/v1/zones/status", (route) =>
    route.fulfill({ json: buildStatusList(described, lockedIds) }),
  );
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
