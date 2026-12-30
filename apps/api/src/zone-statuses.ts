import type { ZoneStatus, ZoneStatusList } from "@openvolt/core/api";
import {
  type AnswerGroup,
  evaluateZone,
  findOldestCountedTime,
  type Report,
} from "@openvolt/core/confidence";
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
import { drizzle } from "drizzle-orm/d1";

import { reports, settings, zoneStatuses } from "./database/schema";

type LastReport = Pick<Report, "answer" | "observedAt">;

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
        .select({ zoneId: zoneStatuses.zoneId })
        .from(zoneStatuses)
        .where(isOpen),
      database
        .select({
          zoneId: reports.zoneId,
          phoneCode: sql<string>`${reports.phoneCode}`,
          answer: reports.answer,
          observedAt: reports.observedAt,
          receivedAt: reports.receivedAt,
        })
        .from(zoneStatuses)
        // Cette jointure garde l'ordre écrit. Sinon, SQLite lit tout
        // l'historique avant de chercher les zones.
        .crossJoin(reports)
        .where(
          and(
            isOpen,
            eq(reports.zoneId, zoneStatuses.zoneId),
            gte(reports.observedAt, findOldestCountedTime(now)),
            eq(reports.consideration, "counted"),
            isNull(reports.hiddenAt),
            isNotNull(reports.phoneCode),
          ),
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
              .where(
                and(
                  eq(reports.zoneId, zoneStatuses.zoneId),
                  ne(reports.consideration, "replaced"),
                  isNull(reports.hiddenAt),
                ),
              )
              // À heure égale, l'absence de courant (« outage ») passe d'abord.
              .orderBy(desc(reports.observedAt), asc(reports.answer))
              .limit(1),
          ),
        )
        .where(isOpen),
      database.select().from(settings).limit(1),
    ]);

  return {
    openZoneIds: new Set(openZones.map(({ zoneId }) => zoneId)),
    countedReports: Map.groupBy(countedReports, ({ zoneId }) => zoneId),
    lastReports: new Map(lastReports.map((report) => [report.zoneId, report])),
    reportsSuspended: currentSettings?.reportsSuspended ?? false,
  };
}

function writeGroup({ count, lastObservedAt }: AnswerGroup) {
  return { count, lastObservedAt: lastObservedAt?.toISOString() ?? null };
}

function writeLastReport({ answer, observedAt }: LastReport) {
  return { answer, observedAt: observedAt.toISOString() };
}

/** Calcule l'état des zones ouvertes. Il n'est jamais enregistré. */
export async function calculateZoneStatuses(
  d1: D1Database,
  now: Date,
): Promise<ZoneStatusList> {
  const stored = await readDatabase(d1, now);

  return {
    calculatedAt: now.toISOString(),
    reportsSuspended: stored.reportsSuspended,
    zones: zones
      .filter(({ id }) => stored.openZoneIds.has(id))
      .map(({ id }): ZoneStatus => {
        const evaluation = evaluateZone(
          stored.countedReports.get(id) ?? [],
          now,
        );
        const lastReport = stored.lastReports.get(id);
        return {
          id,
          ...evaluation,
          outage: writeGroup(evaluation.outage),
          power: writeGroup(evaluation.power),
          lastReport: lastReport ? writeLastReport(lastReport) : null,
        };
      }),
  };
}
