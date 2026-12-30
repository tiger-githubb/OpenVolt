import {
  type ReportReceipt,
  reportReceiptSchema,
  type ReportRefusal,
  reportRefusalSchema,
} from "@openvolt/core/api";
import { type Answer, considerAge } from "@openvolt/core/confidence";

import type { PendingReport } from "./pending-reports";
import { getPhoneCode } from "./phone-code";

const SENDING_TIMEOUT_MILLISECONDS = 20_000;

export type Outcome =
  | { status: "accepted"; receipt: ReportReceipt; isLate: boolean }
  | { status: "refused"; code: ReportRefusal }
  /** Trop ancienne, ou d'une ancienneté inconnue : à ne plus envoyer. */
  | { status: "abandoned"; reason: "expired" | "undated" }
  /** On ne sait pas si l'envoi est arrivé : à réessayer à l'identique. */
  | { status: "failed"; isUnreachable: boolean };

/** Le temps écoulé dans cette page, qui ne dépend pas de l'heure du téléphone. */
const observedTicks = new Map<string, number>();

/** Date une réponse au moment où la personne la donne. */
export function createReport(content: {
  zoneId: string;
  answer: Answer;
  replacesSubmissionId: string | undefined;
}): PendingReport {
  const submissionId = crypto.randomUUID();
  observedTicks.set(submissionId, performance.now());
  return { ...content, submissionId, observedAt: Date.now() };
}

/**
 * L'heure du téléphone peut changer pendant l'attente, souvent au retour du
 * réseau. Dans le doute, garde l'ancienneté la plus grande. Si l'heure a reculé
 * d'une visite à l'autre, l'ancienneté est inconnue.
 */
function measureAgeSeconds({ submissionId, observedAt }: PendingReport) {
  const age = Date.now() - observedAt;
  const tick = observedTicks.get(submissionId);
  if (tick === undefined && age < 0) {
    return undefined;
  }
  const elapsed = tick === undefined ? 0 : performance.now() - tick;
  return Math.floor(Math.max(age, elapsed) / 1000);
}

export async function sendReport(report: PendingReport): Promise<Outcome> {
  const { submissionId, zoneId, answer, replacesSubmissionId } = report;
  const ageSeconds = measureAgeSeconds(report);
  if (ageSeconds === undefined) {
    return { status: "abandoned", reason: "undated" };
  }
  const consideration = considerAge(ageSeconds);
  if (consideration === "invalid") {
    return { status: "abandoned", reason: "expired" };
  }

  let isUnreachable = true;
  try {
    const response = await fetch("/v1/reports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        submissionId,
        zoneId,
        answer,
        ageSeconds,
        phoneCode: getPhoneCode(),
        replacesSubmissionId,
      }),
      signal: AbortSignal.timeout(SENDING_TIMEOUT_MILLISECONDS),
    });
    isUnreachable = false;
    const body: unknown = await response.json();
    if (response.ok) {
      return {
        status: "accepted",
        receipt: reportReceiptSchema.parse(body),
        isLate: consideration === "late",
      };
    }
    const { error } = reportRefusalSchema.parse(body);
    return { status: "refused", code: error.code };
  } catch {
    return { status: "failed", isUnreachable };
  }
}
