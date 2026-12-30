import { Button } from "@openvolt/ui/components/button";
import { CloudOff } from "lucide-react";

import { LoadingIcon } from "../loading-icon";
import { describeOwnAnswer, texts } from "../texts";
import { Notice } from "./notice";
import { arePendingReportsKept, type PendingReport } from "./pending-reports";

type WaitingReportProps = {
  report: PendingReport;
  now: number;
  isSending: boolean;
  /** Faux pendant une suspension : réessayer ou changer ne servirait à rien. */
  canAct: boolean;
  takesFocus: boolean;
  onRetry: () => void;
  onChange: () => void;
};

/** Une réponse gardée sur ce téléphone, sans la présenter comme déjà comptée. */
export function WaitingReport(props: WaitingReportProps) {
  const { report, now, canAct, takesFocus } = props;
  const { title, advice } = arePendingReportsKept()
    ? texts.report.waiting
    : texts.report.failed;
  return (
    <div className="flex flex-col gap-2">
      <Notice
        icon={<CloudOff aria-hidden />}
        title={title}
        takesFocus={takesFocus}
      >
        <p>{describeOwnAnswer(report.answer, report.observedAt, now)}</p>
        <p>{advice}</p>
      </Notice>
      {canAct ? <WaitingActions {...props} /> : null}
    </div>
  );
}

type WaitingActionsProps = Pick<
  WaitingReportProps,
  "isSending" | "onRetry" | "onChange"
>;

function WaitingActions(props: WaitingActionsProps) {
  const { isSending, onRetry, onChange } = props;
  const sharedProps = {
    disabled: isSending,
    focusableWhenDisabled: true,
    className: "aria-disabled:opacity-50",
  };
  return (
    <>
      <Button {...sharedProps} onClick={onRetry}>
        {isSending ? <LoadingIcon data-icon="inline-start" /> : null}
        {isSending ? texts.report.sending : texts.report.retry}
      </Button>
      <Button {...sharedProps} variant="outline" onClick={onChange}>
        {texts.report.change}
      </Button>
    </>
  );
}
