import type { Answer } from "@openvolt/core/confidence";
import { Button } from "@openvolt/ui/components/button";
import { LoaderCircle } from "lucide-react";
import { useId } from "react";

import { useArrivalFocus } from "../arrival-focus";
import { texts } from "../texts";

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
  const titleRef = useArrivalFocus<HTMLHeadingElement>(takesFocus);
  const labels = isAfterOutage
    ? texts.report.answersAfterOutage
    : texts.report.answers;
  const order: Answer[] = isAfterOutage
    ? ["outage", "power"]
    : ["power", "outage"];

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
      {isHome ? null : <p>{texts.report.otherZone}</p>}
      {order.map((answer) => (
        <Button
          key={answer}
          disabled={isSending}
          focusableWhenDisabled
          className="aria-disabled:opacity-50"
          onClick={() => {
            onAnswer(answer);
          }}
        >
          {labels[answer]}
        </Button>
      ))}
      {isSending ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {texts.report.sending}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {texts.report.ownPower(labels.outage)}
        </p>
      )}
    </div>
  );
}
