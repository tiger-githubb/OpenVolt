import type { ZoneStatus } from "./api";

/** Ordre d'affichage : partie 3 de docs/brief-v1.md, « En ce moment ». */
const OUTAGE_STATES = ["outage_likely", "outage_unconfirmed"] as const;

/** Les zones coupées : les probables d'abord, puis de la plus récente à la plus ancienne. */
export function listOutages(statuses: readonly ZoneStatus[]) {
  return OUTAGE_STATES.flatMap((state) =>
    statuses
      .filter((status) => status.state === state)
      .sort((first, second) => findOutageTime(second) - findOutageTime(first)),
  );
}

/** L'heure du groupe « pas de courant » : un retour ne rajeunit pas une coupure. */
function findOutageTime({ outage }: ZoneStatus) {
  return outage.lastObservedAt ? Date.parse(outage.lastObservedAt) : 0;
}
