import type { ReportReceipt, ReportRefusal } from "@openvolt/core/api";
import { useEffect, useState } from "react";

import { createRefresher } from "../zone-status/refresher";
import { forgetLastAnswer, saveLastAnswer } from "./last-answers";
import {
  type PendingReport,
  readPendingReports,
  removePendingReport,
  savePendingReport,
  usePendingReports,
} from "./pending-reports";
import { type Outcome, sendReport } from "./send-report";

/** Doublé après chaque échec, comme les mises à jour de la carte. */
const RETRY_PERIOD_MILLISECONDS = 60_000;

/** Une réponse temporairement refusée reste en attente. */
const IS_TEMPORARY: Record<ReportRefusal, boolean> = {
  reports_suspended: true,
  invalid_request: false,
  unknown_zone: false,
  invalid_age: false,
  zone_locked: false,
  invalid_replacement: false,
  zone_limit_reached: false,
};

/** Ce qu'il faut dire d'une réponse qui n'attend plus. */
export type ReportNews = {
  report: PendingReport;
  reason: "late" | "expired" | "undated" | ReportRefusal;
};

function isToRetry(outcome: Outcome) {
  return (
    outcome.status === "failed" ||
    (outcome.status === "refused" && IS_TEMPORARY[outcome.code])
  );
}

/** Une réponse acceptée à temps se voit déjà dans la fiche de sa zone. */
function findNewsReason(outcome: Outcome): ReportNews["reason"] | undefined {
  switch (outcome.status) {
    case "accepted":
      return outcome.isLate ? "late" : undefined;
    case "refused":
      return outcome.code;
    case "abandoned":
      return outcome.reason;
    case "failed":
      return undefined;
  }
}

type Listeners = {
  onReceipt: (receipt: ReportReceipt) => void;
  onNews: (news: ReportNews) => void;
  onSendingChange: (submissionIds: string[]) => void;
};

/** Envoie les réponses en attente, dès que possible puis de moins en moins souvent. */
function createReportOutbox(listeners: Listeners) {
  const attempts = new Map<string, Promise<Outcome>>();
  let isUnreachable = false;

  const settle = async (report: PendingReport) => {
    const outcome = await sendReport(report);
    if (isToRetry(outcome)) {
      return outcome;
    }
    const wasPending = removePendingReport(report);
    if (outcome.status === "accepted") {
      const { zoneId, submissionId, answer, observedAt } = report;
      saveLastAnswer(zoneId, { submissionId, answer, observedAt });
      listeners.onReceipt(outcome.receipt);
    }
    if (
      outcome.status === "refused" &&
      outcome.code === "invalid_replacement"
    ) {
      // Il n'y a plus rien à corriger : la suite est une nouvelle réponse.
      forgetLastAnswer(report.zoneId, report.replacesSubmissionId);
    }
    const reason = findNewsReason(outcome);
    if (reason && wasPending) {
      listeners.onNews({ report, reason });
    }
    return outcome;
  };

  /** Un seul envoi à la fois pour une même réponse. */
  const attempt = (report: PendingReport) => {
    const { submissionId } = report;
    const current = attempts.get(submissionId);
    if (current) {
      return current;
    }
    const started = settle(report).finally(() => {
      attempts.delete(submissionId);
      listeners.onSendingChange([...attempts.keys()]);
    });
    attempts.set(submissionId, started);
    listeners.onSendingChange([...attempts.keys()]);
    return started;
  };

  const refresher = createRefresher(async () => {
    const outcomes = await Promise.all(readPendingReports().map(attempt));
    isUnreachable = outcomes.some(
      (outcome) => outcome.status === "failed" && outcome.isUnreachable,
    );
    if (outcomes.some(isToRetry)) {
      throw new Error("Des réponses restent en attente");
    }
  }, RETRY_PERIOD_MILLISECONDS);

  /** Un onglet endormi peut manquer le retour du réseau. */
  const reopen = () => {
    if (!document.hidden && isUnreachable) {
      void refresher.refresh();
    }
  };

  return {
    start: () => {
      refresher.start();
      document.addEventListener("visibilitychange", reopen);
    },
    stop: () => {
      refresher.stop();
      document.removeEventListener("visibilitychange", reopen);
    },
    submit: (report: PendingReport) => {
      // Gardée avant l'envoi : la page peut se fermer avant la réponse.
      savePendingReport(report);
      const outcome = attempt(report);
      // Rejoint cet envoi, pour que son échec décide du prochain essai.
      void refresher.refresh();
      return outcome;
    },
  };
}

export type ReportOutbox = {
  pendingReports: PendingReport[];
  /** Les identifiants des réponses en cours d'envoi. */
  sendingIds: string[];
  /** Au plus une nouvelle par zone. */
  news: ReportNews[];
  submit: (report: PendingReport) => Promise<Outcome>;
  dismissNews: (zoneId: string) => void;
};

/** Suit les réponses en attente, quelle que soit la fiche ouverte. */
export function useReportOutbox(
  onReceipt: (receipt: ReportReceipt) => void,
): ReportOutbox {
  const [sendingIds, setSendingIds] = useState<string[]>([]);
  const [news, setNews] = useState<ReportNews[]>([]);
  const dismissNews = (zoneId: string) => {
    setNews((known) => known.filter(({ report }) => report.zoneId !== zoneId));
  };

  const [outbox] = useState(() =>
    createReportOutbox({
      onReceipt,
      onSendingChange: setSendingIds,
      onNews: (latest) => {
        dismissNews(latest.report.zoneId);
        setNews((known) => [...known, latest]);
      },
    }),
  );

  const pendingReports = usePendingReports();
  const hasPending = pendingReports.length > 0;
  useEffect(() => {
    if (!hasPending) {
      return;
    }
    outbox.start();
    return outbox.stop;
  }, [hasPending, outbox]);

  return {
    pendingReports,
    sendingIds,
    news,
    submit: (report) => {
      dismissNews(report.zoneId);
      return outbox.submit(report);
    },
    dismissNews,
  };
}
