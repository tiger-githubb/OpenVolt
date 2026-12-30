import type { ZoneStatus } from "./api";
import { MILLISECONDS_PER_MINUTE } from "./confidence";

const LIFETIME_DAYS = 7;
const LIFETIME_MILLISECONDS = LIFETIME_DAYS * 24 * 60 * MILLISECONDS_PER_MINUTE;

type KnownPower = Pick<ZoneStatus, "teamPowerAt" | "lastReport">;

/**
 * Depuis quand l'équipe sait qu'il y a du courant, ou `null` si ce n'est plus
 * valable : trop ancien, ou contredit par une absence de courant signalée après.
 */
export function keepTeamPower(
  { teamPowerAt, lastReport }: KnownPower,
  now: Date,
) {
  if (teamPowerAt === null) {
    return null;
  }
  const time = Date.parse(teamPowerAt);
  const isExpired = now.getTime() - time > LIFETIME_MILLISECONDS;
  const isContradicted =
    lastReport?.answer === "outage" &&
    Date.parse(lastReport.observedAt) >= time;
  return isExpired || isContradicted ? null : teamPowerAt;
}
