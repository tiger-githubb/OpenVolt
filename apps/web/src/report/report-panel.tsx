import type { ZoneStatus } from "@openvolt/core/api";
import {
  MILLISECONDS_PER_MINUTE,
  REPORT_LIFETIME_MINUTES,
} from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { CircleCheck, CirclePause } from "lucide-react";
import { useState } from "react";

import { describeOwnAnswer, texts } from "../texts";
import { usePhoneTime } from "../zone-status/phone-time";
import type { ZoneStatusesState } from "../zone-status/zone-statuses";
import { type LastAnswer, useLastAnswer } from "./last-answers";
import { Notice } from "./notice";
import type { PendingReport } from "./pending-reports";
import { Question } from "./question";
import { ReportNewsNotice } from "./report-news";
import type { ReportOutbox } from "./report-outbox";
import { findNextStep, findReplacedSubmission, type Step } from "./report-step";
import { createReport } from "./send-report";
import { WaitingReport } from "./waiting-report";

type ReportPanelProps = {
  zone: Zone;
  isHome: boolean;
  state: ZoneStatusesState;
  outbox: ReportOutbox;
};

/** La question et ce que devient la réponse, même sans l'état de la zone. */
export function ReportPanel({
  zone,
  state,
  outbox,
  ...props
}: ReportPanelProps) {
  const statuses = state.status === "ready" ? state.statuses : undefined;
  const [step, setStep] = useReportStep(statuses?.calculatedAt);
  const now = usePhoneTime();
  const news = outbox.news.find(({ report }) => report.zoneId === zone.id);

  return (
    <>
      {news ? (
        <ReportNewsNotice
          news={news}
          now={now}
          takesFocus={step.name === "settled"}
          onDismiss={() => {
            outbox.dismissNews(zone.id);
            // Le bouton disparaît : le clavier continue à la question.
            setStep({
              name: "answering",
              replacesSubmissionId: findReplacedSubmission(step),
            });
          }}
        />
      ) : null}
      <CurrentReport
        {...props}
        status={statuses?.byId.get(zone.id)}
        isSuspended={
          step.name === "suspended" || statuses?.areReportsSuspended === true
        }
        pending={outbox.pendingReports.find(({ zoneId }) => zoneId === zone.id)}
        sendingIds={outbox.sendingIds}
        now={now}
        step={step}
        isResultFocused={step.name === "settled" && !news}
        onStep={setStep}
        onSend={async (report) => {
          const outcome = await outbox.submit(report);
          setStep(findNextStep(outcome, report.replacesSubmissionId));
        }}
      />
    </>
  );
}

type CurrentReportProps = {
  /** Absent si la zone est verrouillée ou si son état n'est pas connu. */
  status: ZoneStatus | undefined;
  isHome: boolean;
  isSuspended: boolean;
  pending: PendingReport | undefined;
  sendingIds: string[];
  now: number;
  step: Step;
  /** Le résultat d'un geste prend le clavier, sauf si un autre message l'a. */
  isResultFocused: boolean;
  onStep: (step: Step) => void;
  onSend: (report: PendingReport) => Promise<void>;
};

/** Un nouvel essai a pu commencer tout seul. */
function isBeingSent({
  pending,
  sendingIds,
}: Pick<CurrentReportProps, "pending" | "sendingIds">) {
  return pending !== undefined && sendingIds.includes(pending.submissionId);
}

function CurrentReport({ status, isSuspended, ...props }: CurrentReportProps) {
  const { pending, step, onStep, onSend } = props;
  const isAnswering = step.name === "answering" || step.name === "sending";

  if (pending && (isSuspended || !isAnswering)) {
    return (
      <>
        {isSuspended ? (
          <SuspendedNotice takesFocus={step.name === "suspended"} />
        ) : null}
        <WaitingReport
          report={pending}
          now={props.now}
          isSending={isBeingSent(props)}
          canAct={!isSuspended}
          takesFocus={props.isResultFocused}
          onRetry={() => void onSend(pending)}
          onChange={() => {
            onStep({
              name: "answering",
              replacesSubmissionId: pending.replacesSubmissionId,
            });
          }}
        />
      </>
    );
  }
  if (!status) {
    return null;
  }
  return isSuspended ? (
    <SuspendedNotice takesFocus={step.name === "suspended"} />
  ) : (
    <OpenQuestion {...props} status={status} />
  );
}

/** La mise à jour suivante dit si les réponses sont encore suspendues. */
function useReportStep(calculatedAt: string | undefined) {
  const [step, setStep] = useState<Step>({ name: "ready" });
  const [checkedAt, setCheckedAt] = useState(calculatedAt);
  if (checkedAt !== calculatedAt) {
    setCheckedAt(calculatedAt);
    if (step.name === "suspended") {
      setStep({ name: "ready" });
    }
  }
  return [step, setStep] as const;
}

type OpenQuestionProps = Omit<CurrentReportProps, "status" | "isSuspended"> & {
  status: ZoneStatus;
};

/** La question, dans une zone ouverte dont l'état est affiché. */
function OpenQuestion(props: OpenQuestionProps) {
  const { status, now, step, pending, onStep, onSend } = props;
  const lastAnswer = useLastAnswer(status.id, now);
  const replacesSubmissionId = findReplacedSubmission(step);
  const isCorrecting = replacesSubmissionId !== undefined;

  return (
    <>
      {lastAnswer && !isCorrecting && !pending ? (
        <LastResult
          lastAnswer={lastAnswer}
          status={status}
          now={now}
          takesFocus={props.isResultFocused}
          onCorrect={() => {
            onStep({
              name: "answering",
              replacesSubmissionId: lastAnswer.submissionId,
            });
          }}
        />
      ) : null}
      <Question
        isHome={props.isHome}
        isAfterOutage={lastAnswer?.answer === "outage" && !isCorrecting}
        isSending={step.name === "sending" || isBeingSent(props)}
        takesFocus={step.name === "answering"}
        onAnswer={(answer) => {
          onStep({ name: "sending", replacesSubmissionId });
          void onSend(
            createReport({ zoneId: status.id, answer, replacesSubmissionId }),
          );
        }}
      />
      {(isCorrecting || pending) && step.name !== "sending" ? (
        <Button
          variant="outline"
          onClick={() => {
            // Rien n'est annulé : une correction en attente reste en attente,
            // car elle est peut-être déjà arrivée.
            onStep({ name: "settled" });
          }}
        >
          {texts.report.keep}
        </Button>
      ) : null}
    </>
  );
}

export function SuspendedNotice({ takesFocus }: { takesFocus: boolean }) {
  const { title, advice } = texts.report.refusals.reports_suspended;
  return (
    <Notice
      icon={<CirclePause aria-hidden />}
      title={title}
      takesFocus={takesFocus}
    >
      {advice}
    </Notice>
  );
}

type LastResultProps = {
  lastAnswer: LastAnswer;
  status: ZoneStatus;
  now: number;
  takesFocus: boolean;
  onCorrect: () => void;
};

/** La réponse de ce téléphone, déjà prise en compte. */
function LastResult(props: LastResultProps) {
  const { lastAnswer, status, now, takesFocus, onCorrect } = props;
  const { answer, observedAt } = lastAnswer;
  // Au-delà, corriger fausserait l'historique sans changer la carte.
  if (now - observedAt > REPORT_LIFETIME_MINUTES * MILLISECONDS_PER_MINUTE) {
    return null;
  }
  const isAlone = answer === "outage" && status.outage.count <= 1;
  return (
    <div className="flex flex-col gap-2">
      <Notice
        icon={<CircleCheck aria-hidden />}
        title={texts.report.accepted}
        takesFocus={takesFocus}
      >
        <p>{describeOwnAnswer(answer, observedAt, now)}</p>
        {isAlone ? <p>{texts.report.checkBreaker}</p> : null}
      </Notice>
      <Button variant="outline" onClick={onCorrect}>
        {texts.report.correct}
      </Button>
    </div>
  );
}
