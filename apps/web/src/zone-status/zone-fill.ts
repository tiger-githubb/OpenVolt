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

/**
 * L'état à montrer. Sans réponse récente, le courant noté par l'équipe compte
 * comme une présence de courant à confirmer.
 */
export function findShownState({ state, teamPowerAt }: ZoneStatus): ZoneState {
  return state === "no_information" && teamPowerAt !== null
    ? "power_unconfirmed"
    : state;
}

export function findStatusFill(status: ZoneStatus) {
  return STATE_FILLS[findShownState(status)][(status.shade ?? 1) - 1];
}

/** L'état de chaque zone ouverte, ou `undefined` tant qu'il n'est pas connu. */
export type KnownStatuses = ReadonlyMap<string, ZoneStatus> | undefined;

/** Avant de connaître les états, seules les préfectures sont verrouillées. */
export function isLocked(zone: Zone, statuses: KnownStatuses) {
  return statuses ? !statuses.has(zone.id) : zone.kind === "prefecture";
}
