import type {
  ReportReceipt,
  ReportRefusal,
  ZoneStatus,
} from "@openvolt/core/api";
import {
  type Answer,
  MILLISECONDS_PER_MINUTE,
  REPORT_LIFETIME_MINUTES,
} from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, CircleCheck, CirclePause } from "lucide-react";
import { useState } from "react";

import { describeOwnAnswer, texts } from "../texts";
import { usePhoneTime } from "../zone-status/phone-time";
import type { ZoneStatusesState } from "../zone-status/zone-statuses";
import { type LastAnswer, useLastAnswer } from "./last-answers";
import { Notice } from "./notice";
import { Question } from "./question";
import {
  findReplacedSubmission,
  type Step,
  useReportStep,
} from "./report-step";

type ReportPanelProps = {
  zone: Zone;
  isHome: boolean;
  state: ZoneStatusesState;
  onReceipt: (receipt: ReportReceipt) => void;
};

/** La question, dans une zone ouverte dont l'état est affiché. */
export function ReportPanel({ zone, state, ...props }: ReportPanelProps) {
  const statuses = state.status === "ready" ? state.statuses : undefined;
  const status = statuses?.byId.get(zone.id);
  if (!status) {
    return null;
  }
  return statuses?.areReportsSuspended ? (
    <SuspendedNotice takesFocus={false} />
  ) : (
    <OpenReportPanel
      status={status}
      calculatedAt={statuses?.calculatedAt}
      {...props}
    />
  );
}

type OpenReportPanelProps = {
  status: ZoneStatus;
  calculatedAt: string | undefined;
  isHome: boolean;
  onReceipt: (receipt: ReportReceipt) => void;
};

function OpenReportPanel(props: OpenReportPanelProps) {
  const { status, calculatedAt, isHome, onReceipt } = props;
  const { step, setStep, send } = useReportStep(onReceipt);
  // La mise à jour suivante dit si les réponses sont encore suspendues.
  const [checkedAt, setCheckedAt] = useState(calculatedAt);
  if (checkedAt !== calculatedAt) {
    setCheckedAt(calculatedAt);
    if (isSuspension(step)) {
      setStep({ name: "ready" });
    }
  }
  const now = usePhoneTime();
  const lastAnswer = useLastAnswer(status.id, now);
  const replacesSubmissionId = findReplacedSubmission(step);
  const isCorrecting = replacesSubmissionId !== undefined;

  const answerQuestion = (answer: Answer) => {
    void send({
      submissionId: crypto.randomUUID(),
      zoneId: status.id,
      answer,
      observedAt: Date.now(),
      replacesSubmissionId,
    });
  };

  if (step.name === "failed") {
    return (
      <FailedReport
        onRetry={() => void send(step.report)}
        onChange={() => {
          setStep({ name: "answering", replacesSubmissionId });
        }}
      />
    );
  }
  if (isSuspension(step)) {
    return <SuspendedNotice takesFocus />;
  }

  return (
    <>
      <LastResult
        step={step}
        lastAnswer={isCorrecting ? undefined : lastAnswer}
        status={status}
        now={now}
        onCorrect={(submissionId) => {
          setStep({ name: "answering", replacesSubmissionId: submissionId });
        }}
      />
      <Question
        isHome={isHome}
        isAfterOutage={lastAnswer?.answer === "outage" && !isCorrecting}
        isSending={step.name === "sending"}
        takesFocus={step.name === "answering"}
        onAnswer={answerQuestion}
      />
      {isCorrecting && step.name !== "sending" ? (
        <Button
          variant="outline"
          onClick={() => {
            setStep({ name: "accepted" });
          }}
        >
          {texts.report.keep}
        </Button>
      ) : null}
    </>
  );
}

function isSuspension(step: Step) {
  return step.name === "refused" && step.code === "reports_suspended";
}

type FailedReportProps = { onRetry: () => void; onChange: () => void };

function FailedReport({ onRetry, onChange }: FailedReportProps) {
  return (
    <div className="flex flex-col gap-2">
      <Notice
        icon={<CircleAlert aria-hidden />}
        title={texts.report.failed.title}
        takesFocus
      >
        {texts.report.failed.advice}
      </Notice>
      <Button onClick={onRetry}>{texts.report.retry}</Button>
      <Button variant="outline" onClick={onChange}>
        {texts.report.change}
      </Button>
    </div>
  );
}

function RefusedNotice({ code }: { code: ReportRefusal }) {
  const { title, advice } = texts.report.refusals[code];
  return (
    <Notice icon={<CircleAlert aria-hidden />} title={title} takesFocus>
      {advice}
    </Notice>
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
  step: Step;
  lastAnswer: LastAnswer | undefined;
  status: ZoneStatus;
  now: number;
  onCorrect: (submissionId: string) => void;
};

/** Le refus de l'envoi, ou la réponse de ce téléphone déjà prise en compte. */
function LastResult(props: LastResultProps) {
  const { step, lastAnswer, status, now, onCorrect } = props;
  if (step.name === "refused") {
    return <RefusedNotice code={step.code} />;
  }
  if (!lastAnswer) {
    return null;
  }
  const { submissionId, answer, observedAt } = lastAnswer;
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
        takesFocus={step.name === "accepted"}
      >
        <p>{describeOwnAnswer(answer, observedAt, now)}</p>
        {isAlone ? <p>{texts.report.checkBreaker}</p> : null}
      </Notice>
      <Button
        variant="outline"
        onClick={() => {
          onCorrect(submissionId);
        }}
      >
        {texts.report.correct}
      </Button>
    </div>
  );
}
