import type { ZoneStatus } from "./api";
import { type AnswerGroup, evaluateGroups } from "./confidence";
import { keepTeamPower } from "./team-power";

type WrittenGroup = ZoneStatus["outage"];

function readGroup({ count, lastObservedAt }: WrittenGroup): AnswerGroup {
  return {
    count,
    lastObservedAt: lastObservedAt === null ? null : new Date(lastObservedAt),
  };
}

export function writeGroup({
  count,
  lastObservedAt,
}: AnswerGroup): WrittenGroup {
  return { count, lastObservedAt: lastObservedAt?.toISOString() ?? null };
}

/**
 * Un état reçu plus tôt, tel que les règles le voient maintenant. Sans mise à
 * jour, une coupure ne reste donc pas affichée au-delà des limites du brief.
 * L'âge de chaque réponse n'est pas connu : le nombre affiché est un maximum.
 */
export function ageZoneStatus(status: ZoneStatus, now: Date): ZoneStatus {
  const evaluation = evaluateGroups(
    { outage: readGroup(status.outage), power: readGroup(status.power) },
    now,
  );
  return {
    ...status,
    ...evaluation,
    outage: writeGroup(evaluation.outage),
    power: writeGroup(evaluation.power),
    teamPowerAt: keepTeamPower(status, now),
  };
}
