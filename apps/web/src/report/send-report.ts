import {
  type ReportReceipt,
  reportReceiptSchema,
  type ReportRefusal,
  reportRefusalSchema,
} from "@openvolt/core/api";
import type { Answer } from "@openvolt/core/confidence";

import { getPhoneCode } from "./phone-code";

const SENDING_TIMEOUT_MILLISECONDS = 20_000;

/** Une réponse à envoyer. Un nouvel essai la reprend telle quelle. */
export type PendingReport = {
  submissionId: string;
  zoneId: string;
  answer: Answer;
  /** À l'heure de ce téléphone. */
  observedAt: number;
  replacesSubmissionId?: string;
};

type Outcome =
  | { status: "accepted"; receipt: ReportReceipt }
  | { status: "refused"; code: ReportRefusal }
  /** On ne sait pas si l'envoi est arrivé : à réessayer à l'identique. */
  | { status: "failed" };

export async function sendReport(report: PendingReport): Promise<Outcome> {
  const { observedAt, ...content } = report;
  const ageSeconds = Math.floor((Date.now() - observedAt) / 1000);
  try {
    const response = await fetch("/v1/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...content,
        // L'heure du téléphone a pu reculer depuis.
        ageSeconds: Math.max(0, ageSeconds),
        phoneCode: getPhoneCode(),
      }),
      signal: AbortSignal.timeout(SENDING_TIMEOUT_MILLISECONDS),
    });
    const body: unknown = await response.json();
    if (response.ok) {
      return { status: "accepted", receipt: reportReceiptSchema.parse(body) };
    }
    const { error } = reportRefusalSchema.parse(body);
    return { status: "refused", code: error.code };
  } catch {
    return { status: "failed" };
  }
}
