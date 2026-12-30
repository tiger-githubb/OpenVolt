import { ANSWERS } from "@openvolt/core/confidence";
import { useMemo, useSyncExternalStore } from "react";
import * as z from "zod/mini";

import { createStoredText } from "../stored-text";

const pendingReportSchema = z.object({
  /** Le même à chaque nouvel essai : la réponse ne compte qu'une fois. */
  submissionId: z.uuid(),
  zoneId: z.string(),
  answer: z.enum(ANSWERS),
  /** À l'heure de ce téléphone. */
  observedAt: z.int(),
  replacesSubmissionId: z.optional(z.uuid()),
});

/** Une réponse à envoyer. Un nouvel essai la reprend telle quelle. */
export type PendingReport = z.infer<typeof pendingReportSchema>;

const storedReports = createStoredText("ezo.pending-reports");

function parseReports(text: string | null): PendingReport[] {
  try {
    return z.array(pendingReportSchema).parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}

function writeReports(reports: PendingReport[]) {
  storedReports.write(reports.length > 0 ? JSON.stringify(reports) : null);
}

export function readPendingReports() {
  return parseReports(storedReports.read());
}

/** Une seule réponse attend par zone : la plus récente. */
export function savePendingReport(report: PendingReport) {
  const others = readPendingReports().filter(
    ({ zoneId }) => zoneId !== report.zoneId,
  );
  writeReports([...others, report]);
}

/** Renvoie `false` si une autre réponse, ou un autre onglet, a pris sa place. */
export function removePendingReport({ submissionId }: PendingReport) {
  const reports = readPendingReports();
  const others = reports.filter(
    (report) => report.submissionId !== submissionId,
  );
  if (others.length === reports.length) {
    return false;
  }
  writeReports(others);
  return true;
}

export function usePendingReports() {
  const text = useSyncExternalStore(
    storedReports.subscribe,
    storedReports.read,
    () => null,
  );
  return useMemo(() => parseReports(text), [text]);
}

/** Faux si le navigateur refuse de retenir les réponses après la visite. */
export const arePendingReportsKept = storedReports.isKept;
