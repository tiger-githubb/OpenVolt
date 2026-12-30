import type { Answer } from "@openvolt/core/confidence";
import { Button } from "@openvolt/ui/components/button";
import { Zap, ZapOff } from "lucide-react";
import { useId } from "react";

import { useArrivalFocus } from "../arrival-focus";
import { LoadingIcon } from "../loading-icon";
import { texts } from "../texts";

const ANSWER_ICONS = { power: Zap, outage: ZapOff };
const ANSWERS: Answer[] = ["power", "outage"];

type QuestionProps = {
  isHome: boolean;
  /** Ce téléphone a déjà signalé une absence de courant ici. */
  isAfterOutage: boolean;
  isSending: boolean;
  takesFocus: boolean;
  onAnswer: (answer: Answer) => void;
};

export function Question(props: QuestionProps) {
  const { isHome, isAfterOutage, isSending, takesFocus, onAnswer } = props;
  const titleId = useId();
  const titleRef = useArrivalFocus<HTMLHeadingElement>({ takesFocus });
  const labels = isAfterOutage
    ? texts.report.answersAfterOutage
    : texts.report.answers;

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col gap-2">
      <h3
        ref={titleRef}
        id={titleId}
        tabIndex={-1}
        className="font-semibold outline-none"
      >
        {texts.report.question}
      </h3>
      <p className="text-sm text-muted-foreground">
        {isHome ? texts.report.ownPower : texts.report.otherZone}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {ANSWERS.map((answer) => {
          const Icon = ANSWER_ICONS[answer];
          return (
            <Button
              key={answer}
              disabled={isSending}
              focusableWhenDisabled
              className="h-12 aria-disabled:opacity-50"
              aria-label={labels[answer].name}
              onClick={() => {
                onAnswer(answer);
              }}
            >
              <Icon aria-hidden data-icon="inline-start" />
              {labels[answer].label}
            </Button>
          );
        })}
      </div>
      {isSending ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoadingIcon />
          {texts.report.sending}
        </p>
      ) : null}
    </div>
  );
}
