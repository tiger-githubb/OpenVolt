import type { DetailedReportPage } from "@openvolt/core/admin";
import { desc, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { reports } from "../database/schema";

const REPORTS_PER_PAGE = 20;
/** Assez pour repérer un même téléphone, sans donner son code. */
const SHORT_CODE_LENGTH = 6;

/**
 * Les derniers signalements reçus, ou ceux reçus avant `before`. Leur numéro
 * suit l'ordre de réception : l'heure, elle, est arrondie après 21 jours. La
 * lecture s'arrête à la fin de la page, sans parcourir l'historique.
 */
export async function listDetailedReports(
  d1: D1Database,
  before: number | undefined,
): Promise<DetailedReportPage> {
  const rows = await drizzle(d1)
    .select({
      id: reports.id,
      zoneId: reports.zoneId,
      answer: reports.answer,
      observedAt: reports.observedAt,
      receivedAt: reports.receivedAt,
      consideration: reports.consideration,
      hiddenAt: reports.hiddenAt,
      // Raccourci par la base : le code entier n'arrive jamais jusqu'ici.
      shortPhoneCode: sql<
        string | null
      >`substr(${reports.phoneCode}, 1, ${SHORT_CODE_LENGTH})`,
    })
    .from(reports)
    .where(before === undefined ? undefined : lt(reports.id, before))
    .orderBy(desc(reports.id))
    // Un de plus, pour savoir s'il y a une suite.
    .limit(REPORTS_PER_PAGE + 1);

  const page = rows.slice(0, REPORTS_PER_PAGE);
  const hasMore = rows.length > page.length;
  return {
    reports: page.map(({ observedAt, receivedAt, hiddenAt, ...report }) => ({
      ...report,
      observedAt: observedAt.toISOString(),
      receivedAt: receivedAt.toISOString(),
      isHidden: hiddenAt !== null,
    })),
    nextBefore: hasMore ? (page.at(-1)?.id ?? null) : null,
  };
}
