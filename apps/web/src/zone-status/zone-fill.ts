import type { ZoneStatus } from "@openvolt/core/api";
import type { ZoneState } from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";

/** Les couleurs d'un état, une par nuance. */
export const STATE_FILLS: Record<ZoneState, string[]> = {
  outage_unconfirmed: [
    "fill-outage-unconfirmed-1",
    "fill-outage-unconfirmed-2",
  ],
  outage_likely: [
    "fill-outage-likely-1",
    "fill-outage-likely-2",
    "fill-outage-likely-3",
  ],
  power_unconfirmed: ["fill-power-unconfirmed-1", "fill-power-unconfirmed-2"],
  power_available: ["fill-power-available-1", "fill-power-available-2"],
  no_information: ["fill-no-information"],
};

export const NO_OUTAGE_FILL = "fill-no-outage";

/**
 * Personne ne signale de coupure en ce moment. Une dernière réponse « pas de
 * courant » empêche de le dire : la coupure a pu durer sans nouvelle réponse.
 */
export function hasNoReportedOutage({ state, lastReport }: ZoneStatus) {
  return state === "no_information" && lastReport?.answer !== "outage";
}

export function findStatusFill(status: ZoneStatus) {
  const { state, shade } = status;
  if (hasNoReportedOutage(status)) {
    return NO_OUTAGE_FILL;
  }
  return STATE_FILLS[state][(shade ?? 1) - 1];
}

/** L'état de chaque zone ouverte, ou `undefined` tant qu'il n'est pas connu. */
export type KnownStatuses = ReadonlyMap<string, ZoneStatus> | undefined;

/** Avant de connaître les états, seules les préfectures sont verrouillées. */
export function isLocked(zone: Zone, statuses: KnownStatuses) {
  return statuses ? !statuses.has(zone.id) : zone.kind === "prefecture";
}
