import { writeGroup } from "@openvolt/core/aging";
import type { ZoneStatus, ZoneStatusList } from "@openvolt/core/api";
import {
  evaluateZone,
  findOldestCountedTime,
  type Report,
} from "@openvolt/core/confidence";
import { keepTeamPower } from "@openvolt/core/team-power";
import { zones } from "@openvolt/core/zones";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  ne,
  sql,
} from "drizzle-orm";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";

import { reports, settings, zoneStatuses } from "./database/schema";

type LastReport = Pick<Report, "answer" | "observedAt">;

/** Les signalements qui changent la carte. */
function isCounted(now: Date) {
  return and(
    gte(reports.observedAt, findOldestCountedTime(now)),
    eq(reports.consideration, "counted"),
    isNull(reports.hiddenAt),
    isNotNull(reports.phoneCode),
  );
}

/** Ceux qui peuvent servir de rappel, même anciens. */
const isKnown = and(
  ne(reports.consideration, "replaced"),
  isNull(reports.hiddenAt),
);

// À heure égale, l'absence de courant (« outage ») passe d'abord.
const latestFirst = [desc(reports.observedAt), asc(reports.answer)];

const countedColumns = {
  zoneId: reports.zoneId,
  phoneCode: sql<string>`${reports.phoneCode}`,
  answer: reports.answer,
  observedAt: reports.observedAt,
  receivedAt: reports.receivedAt,
};

/**
 * Lit tout en une fois, pour que les réponses et leur rappel concordent. Partir
 * des zones ouvertes fait passer chaque lecture par l'index des signalements :
 * leur historique, gardé sans limite, n'est jamais parcouru en entier.
 */
async function readDatabase(d1: D1Database, now: Date) {
  const database = drizzle(d1);
  const isOpen = eq(zoneStatuses.status, "open");

  const [openZones, countedReports, lastReports, [currentSettings]] =
    await database.batch([
      database
        .select({
          zoneId: zoneStatuses.zoneId,
          teamPowerAt: zoneStatuses.teamPowerAt,
        })
        .from(zoneStatuses)
        .where(isOpen),
      database
        .select(countedColumns)
        .from(zoneStatuses)
        // Cette jointure garde l'ordre écrit. Sinon, SQLite lit tout
        // l'historique avant de chercher les zones.
        .crossJoin(reports)
        .where(
          and(isOpen, eq(reports.zoneId, zoneStatuses.zoneId), isCounted(now)),
        ),
      database
        .select({
          zoneId: reports.zoneId,
          answer: reports.answer,
          observedAt: reports.observedAt,
        })
        .from(zoneStatuses)
        .innerJoin(
          reports,
          eq(
            reports.id,
            database
              .select({ id: reports.id })
              .from(reports)
              .where(and(eq(reports.zoneId, zoneStatuses.zoneId), isKnown))
              .orderBy(...latestFirst)
              .limit(1),
          ),
        )
        .where(isOpen),
      database.select().from(settings).limit(1),
    ]);

  return {
    openZones: new Map(openZones.map((zone) => [zone.zoneId, zone])),
    countedReports: Map.groupBy(countedReports, ({ zoneId }) => zoneId),
    lastReports: new Map(lastReports.map((report) => [report.zoneId, report])),
    areReportsSuspended: currentSettings?.areReportsSuspended ?? false,
  };
}

function writeLastReport({ answer, observedAt }: LastReport) {
  return { answer, observedAt: observedAt.toISOString() };
}

type StoredZone = {
  id: string;
  countedReports: Report[] | undefined;
  lastReport: LastReport | undefined;
  teamPowerAt: Date | null | undefined;
};

/** L'état d'une zone n'est jamais enregistré. */
export function describeZone(stored: StoredZone, now: Date): ZoneStatus {
  const { id, countedReports = [], teamPowerAt } = stored;
  const evaluation = evaluateZone(countedReports, now);
  const lastReport = stored.lastReport
    ? writeLastReport(stored.lastReport)
    : null;
  return {
    id,
    ...evaluation,
    outage: writeGroup(evaluation.outage),
    power: writeGroup(evaluation.power),
    lastReport,
    teamPowerAt: keepTeamPower(
      { teamPowerAt: teamPowerAt?.toISOString() ?? null, lastReport },
      now,
    ),
  };
}

/** De quoi décrire une seule zone, à lire avec d'autres requêtes. */
export function selectZoneReports(
  database: DrizzleD1Database,
  zoneId: string,
  now: Date,
) {
  const isInZone = eq(reports.zoneId, zoneId);
  return [
    database
      .select(countedColumns)
      .from(reports)
      .where(and(isInZone, isCounted(now))),
    database
      .select({ answer: reports.answer, observedAt: reports.observedAt })
      .from(reports)
      .where(and(isInZone, isKnown))
      .orderBy(...latestFirst)
      .limit(1),
    database
      .select({ teamPowerAt: zoneStatuses.teamPowerAt })
      .from(zoneStatuses)
      .where(eq(zoneStatuses.zoneId, zoneId)),
  ] as const;
}

export type CalculatedStatuses = Omit<ZoneStatusList, "sentAt">;

/** À appeler à l'envoi : l'état calculé peut sortir du cache. */
export function stampSending(statuses: CalculatedStatuses): ZoneStatusList {
  return { ...statuses, sentAt: new Date().toISOString() };
}

/** Calcule l'état des zones ouvertes. */
export async function calculateZoneStatuses(
  d1: D1Database,
  now: Date,
): Promise<CalculatedStatuses> {
  const stored = await readDatabase(d1, now);

  return {
    calculatedAt: now.toISOString(),
    areReportsSuspended: stored.areReportsSuspended,
    zones: zones
      .filter(({ id }) => stored.openZones.has(id))
      .map(({ id }) =>
        describeZone(
          {
            id,
            countedReports: stored.countedReports.get(id),
            lastReport: stored.lastReports.get(id),
            teamPowerAt: stored.openZones.get(id)?.teamPowerAt,
          },
          now,
        ),
      ),
  };
}
