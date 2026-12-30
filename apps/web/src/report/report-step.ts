import type { ReportReceipt, ReportRefusal } from "@openvolt/core/api";
import { useState } from "react";

import { saveLastAnswer } from "./last-answers";
import { type PendingReport, sendReport } from "./send-report";

export type Step =
  | { name: "ready" }
  | { name: "correcting" }
  | { name: "sending"; report: PendingReport }
  | { name: "accepted" }
  | { name: "refused"; code: ReportRefusal }
  | { name: "failed"; report: PendingReport };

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
          saveLastAnswer(report.zoneId);
        }
        setStep({ name: "refused", code: outcome.code });
        return;
      case "failed":
        setStep({ name: "failed", report });
    }
  };

  return { step, setStep, send };
}
