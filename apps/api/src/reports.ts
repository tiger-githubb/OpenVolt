import type {
  ReportReceipt,
  ReportRefusal,
  ReportSubmission,
} from "@openvolt/core/api";
import { considerAge } from "@openvolt/core/confidence";
import { zones } from "@openvolt/core/zones";
import { and, eq, ne, type SQL, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { reports } from "./database/schema";
import { describeZone, selectZoneReports } from "./zone-statuses";

const MAXIMUM_ZONES_PER_PHONE = 3;
const ZONE_LIMIT_PERIOD_MILLISECONDS = 60 * 60 * 1000;

/** Pour une requête qui calcule une valeur sans lire de table. */
const ONE_ROW = sql`(SELECT 1)`;

export const REFUSALS = {
  invalid_request: { httpStatus: 400, message: "Requête invalide" },
  unknown_zone: { httpStatus: 404, message: "Zone inconnue" },
  invalid_age: {
    httpStatus: 400,
    message: "L'ancienneté doit être comprise entre 0 et 24 heures",
  },
  reports_suspended: {
    httpStatus: 503,
    message: "Les signalements sont suspendus",
  },
  zone_locked: {
    httpStatus: 409,
    message: "Cette zone n'est pas encore ouverte aux signalements",
  },
  invalid_replacement: {
    httpStatus: 409,
    message:
      "Le signalement à corriger doit venir du même téléphone et de la même zone",
  },
  zone_limit_reached: {
    httpStatus: 429,
    message: "Un téléphone peut signaler dans 3 zones par heure",
  },
} as const satisfies Record<
  ReportRefusal,
  { httpStatus: number; message: string }
>;

type Result = ReportReceipt | { refusal: ReportRefusal };

/**
 * Enregistre un signalement et renvoie le nouvel état de sa zone. D1 exécute le
 * lot d'un seul tenant : des envois simultanés ne contournent ni la limite de
 * zones, ni l'unicité d'un envoi.
 */
export async function receiveReport(
  d1: D1Database,
  submission: ReportSubmission,
  now: Date,
): Promise<Result> {
  const { submissionId, zoneId, answer, ageSeconds, phoneCode } = submission;
  if (!zones.some(({ id }) => id === zoneId)) {
    return { refusal: "unknown_zone" };
  }
  const consideration = considerAge(ageSeconds);
  if (consideration === "invalid") {
    return { refusal: "invalid_age" };
  }

  const database = drizzle(d1);
  const isThisSubmission = eq(reports.submissionId, submissionId);
  const refusal = findRefusal(submission, now);
  const observedAt = now.getTime() - ageSeconds * 1000;

  const [, , [stored], [decision], countedReports, [lastReport]] =
    await database.batch([
      database
        .insert(reports)
        // Les colonnes suivent l'ordre du schéma.
        .select(
          sql`SELECT
            NULL, ${zoneId}, ${answer}, ${observedAt}, ${now.getTime()},
            CASE WHEN ${isOutdated(submission, observedAt)}
              THEN 'replaced' ELSE ${consideration} END,
            NULL, ${phoneCode}, ${submissionId}, replaced_id
          -- LIMIT évite que SQLite cherche deux fois la réponse à remplacer.
          FROM (SELECT ${findReplacedId(submission)} AS replaced_id LIMIT 1)
          WHERE ${refusal} IS NULL`,
        )
        .onConflictDoNothing({ target: reports.submissionId }),
      database
        .update(reports)
        .set({ consideration: "replaced" })
        .where(
          eq(
            reports.id,
            database
              .select({ id: reports.replacesId })
              .from(reports)
              // Dépassée dès son arrivée, une correction ne remplace rien.
              .where(
                and(isThisSubmission, ne(reports.consideration, "replaced")),
              ),
          ),
        ),
      database
        .select({
          zoneId: reports.zoneId,
          answer: reports.answer,
          phoneCode: reports.phoneCode,
        })
        .from(reports)
        .where(isThisSubmission),
      database
        .select({ refusal: sql<ReportRefusal | null>`${refusal}` })
        .from(ONE_ROW),
      ...selectZoneReports(database, zoneId, now),
    ]);

  if (!stored) {
    return { refusal: decision?.refusal ?? "invalid_request" };
  }
  // Un envoi répété est accepté, même si les règles le refuseraient à présent.
  const isSameReport =
    stored.zoneId === zoneId &&
    stored.answer === answer &&
    stored.phoneCode === phoneCode;
  if (!isSameReport) {
    return { refusal: "invalid_request" };
  }
  return {
    // Après l'enregistrement : un état lu juste avant, sans ce signalement,
    // porte ainsi une heure plus ancienne et le téléphone l'écarte.
    calculatedAt: new Date().toISOString(),
    zone: describeZone({ id: zoneId, countedReports, lastReport }, now),
  };
}

/** La raison de refuser ce signalement d'après la base, ou NULL. */
function findRefusal(submission: ReportSubmission, now: Date): SQL {
  const { zoneId, phoneCode, replacesSubmissionId } = submission;
  const oldestReceived = now.getTime() - ZONE_LIMIT_PERIOD_MILLISECONDS;
  return sql`CASE
    WHEN EXISTS (SELECT 1 FROM settings WHERE reports_suspended)
      THEN 'reports_suspended'
    WHEN NOT EXISTS (
      SELECT 1 FROM zone_statuses WHERE zone_id = ${zoneId} AND status = 'open'
    ) THEN 'zone_locked'
    WHEN ${replacesSubmissionId ?? null} IS NOT NULL
      AND ${findReplacedId(submission)} IS NULL
      THEN 'invalid_replacement'
    WHEN (
      SELECT count(DISTINCT zone_id) FROM reports
      WHERE phone_code = ${phoneCode}
        AND received_at > ${oldestReceived}
        AND zone_id <> ${zoneId}
    ) >= ${MAXIMUM_ZONES_PER_PHONE} THEN 'zone_limit_reached'
  END`;
}

/**
 * On ne corrige que sa propre réponse, dans la même zone. Si elle a déjà été
 * corrigée sans que le téléphone le sache, c'est la dernière correction qui est
 * remplacée : une seule réponse compte à la fin.
 *
 * `UNION` arrête la recherche si des liens tournaient en rond. Le code du
 * téléphone évite de parcourir tout l'historique.
 */
function findReplacedId(submission: ReportSubmission): SQL {
  const { zoneId, phoneCode, replacesSubmissionId } = submission;
  return sql`(
    WITH RECURSIVE corrections (id, consideration) AS (
      SELECT id, consideration FROM reports
      WHERE submission_id = ${replacesSubmissionId ?? null}
        AND phone_code = ${phoneCode}
        AND zone_id = ${zoneId}
      UNION
      SELECT reports.id, reports.consideration FROM corrections
      JOIN reports ON reports.replaces_id = corrections.id
      WHERE reports.phone_code = ${phoneCode}
    )
    SELECT id FROM corrections
    ORDER BY consideration = 'replaced', id DESC
    LIMIT 1
  )`;
}

/**
 * Une correction gardée sans réseau peut arriver après une autre, plus récente :
 * elle rejoint alors l'historique sans prendre sa place. Elle reste toujours
 * plus récente que la réponse qu'elle désigne, même si l'heure du téléphone a
 * changé entre-temps.
 */
function isOutdated(submission: ReportSubmission, observedAt: number): SQL {
  return sql`EXISTS (
    SELECT 1 FROM reports
    WHERE id = replaced_id
      AND submission_id <> ${submission.replacesSubmissionId ?? null}
      AND observed_at > ${observedAt}
  )`;
}
