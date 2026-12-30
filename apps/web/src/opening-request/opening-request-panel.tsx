import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useState } from "react";

import { LoadingIcon } from "../loading-icon";
import { Notice } from "../report/notice";
import { texts } from "../texts";
import { isLocked } from "../zone-status/zone-fill";
import type { ZoneStatusesState } from "../zone-status/zone-statuses";
import {
  saveRequestedPrefecture,
  useIsRequested,
} from "./requested-prefectures";
import {
  type OpeningOutcome,
  sendOpeningRequest,
} from "./send-opening-request";

type Step = { status: "ready" } | { status: "sending" } | OpeningOutcome;

type OpeningRequestPanelProps = { zone: Zone; state: ZoneStatusesState };

/** La demande d'ouverture, dans une préfecture verrouillée seulement. */
export function OpeningRequestPanel(props: OpeningRequestPanelProps) {
  const { zone, state } = props;
  const statuses = state.status === "ready" ? state.statuses.byId : undefined;
  // Une demande porte sur une préfecture, pas sur une zone locale verrouillée.
  return zone.kind === "prefecture" && isLocked(zone, statuses) ? (
    <LockedPrefecturePanel prefectureId={zone.id} />
  ) : null;
}

function LockedPrefecturePanel({ prefectureId }: { prefectureId: string }) {
  const [step, setStep] = useState<Step>({ status: "ready" });
  const isRequested = useIsRequested(prefectureId);

  const send = async () => {
    setStep({ status: "sending" });
    const outcome = await sendOpeningRequest(prefectureId);
    if (outcome.status === "accepted") {
      saveRequestedPrefecture(prefectureId);
    }
    setStep(outcome);
  };

  if (isRequested) {
    return (
      <Notice
        icon={<CircleCheck aria-hidden />}
        title={texts.openingRequest.accepted.title}
        takesFocus={step.status === "accepted"}
      >
        {texts.openingRequest.accepted.advice}
      </Notice>
    );
  }
  if (step.status === "refused") {
    return <ProblemNotice {...texts.openingRequest.refusals[step.code]} />;
  }

  const isSending = step.status === "sending";
  return (
    <div className="flex flex-col gap-2">
      {step.status === "failed" ? (
        <ProblemNotice {...texts.openingRequest.failed} />
      ) : null}
      <Button
        disabled={isSending}
        focusableWhenDisabled
        className="aria-disabled:opacity-50"
        onClick={() => void send()}
      >
        {step.status === "failed"
          ? texts.openingRequest.retry
          : texts.openingRequest.send}
      </Button>
      {isSending ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          <LoadingIcon />
          {texts.openingRequest.sending}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          {texts.openingRequest.privacy}
        </p>
      )}
    </div>
  );
}

function ProblemNotice({ title, advice }: { title: string; advice: string }) {
  return (
    <Notice icon={<CircleAlert aria-hidden />} title={title} takesFocus>
      {advice}
    </Notice>
  );
}
