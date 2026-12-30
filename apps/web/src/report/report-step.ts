import type { ReportReceipt, ReportRefusal } from "@openvolt/core/api";
import { useState } from "react";

import { saveLastAnswer } from "./last-answers";
import { type PendingReport, sendReport } from "./send-report";

export type Step =
  | { name: "ready" }
  /** De retour à la question, pour corriger une réponse ou en changer. */
  | { name: "answering"; replacesSubmissionId?: string }
  | { name: "sending"; report: PendingReport }
  | { name: "accepted" }
  | { name: "refused"; code: ReportRefusal; replacesSubmissionId?: string }
  | { name: "failed"; report: PendingReport };

/** La réponse à corriger, gardée tant que la correction n'est pas acceptée. */
export function findReplacedSubmission(step: Step) {
  switch (step.name) {
    case "answering":
    case "refused":
      return step.replacesSubmissionId;
    case "sending":
    case "failed":
      return step.report.replacesSubmissionId;
    case "ready":
    case "accepted":
      return undefined;
  }
}

/** Où en est la personne, de la question à la confirmation. */
export function useReportStep(onReceipt: (receipt: ReportReceipt) => void) {
  const [step, setStep] = useState<Step>({ name: "ready" });

  const send = async (report: PendingReport) => {
    setStep({ name: "sending", report });
    const outcome = await sendReport(report);
    switch (outcome.status) {
      case "accepted": {
        const { zoneId, submissionId, answer, observedAt } = report;
        saveLastAnswer(zoneId, { submissionId, answer, observedAt });
        onReceipt(outcome.receipt);
        setStep({ name: "accepted" });
        return;
      }
      case "refused":
        if (outcome.code === "invalid_replacement") {
          // Il n'y a plus rien à corriger : la suite est une nouvelle réponse.
          saveLastAnswer(report.zoneId);
          setStep({ name: "refused", code: outcome.code });
          return;
        }
        setStep({
          name: "refused",
          code: outcome.code,
          replacesSubmissionId: report.replacesSubmissionId,
        });
        return;
      case "failed":
        setStep({ name: "failed", report });
    }
  };

  return { step, setStep, send };
}
