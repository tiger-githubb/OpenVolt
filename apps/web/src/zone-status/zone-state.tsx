import type { ZoneStatus } from "@openvolt/core/api";
import { findLeadingAnswer } from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { LockedNotice } from "../home-zone/locked-notice";
import {
  describeAnswers,
  describeContraryAnswers,
  describeLastReport,
  texts,
} from "../texts";
import { ColorSample } from "./color-sample";
import { findStatusFill } from "./zone-fill";
import type { ZoneStatusesState } from "./zone-statuses";

const CLOCK_STEP_MILLISECONDS = 15_000;

type ZoneStateProps = {
  zone: Zone;
  state: ZoneStatusesState;
  onRetry: () => void;
};

/** L'état d'une zone, ou la raison pour laquelle il n'est pas affiché. */
export function ZoneState({ zone, state, onRetry }: ZoneStateProps) {
  switch (state.status) {
    case "loading":
      return (
        <p role="status" className="flex items-center gap-2">
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
          {texts.zoneStatus.loading}
        </p>
      );
    case "failed":
      return (
        <div className="flex flex-col gap-2">
          <Alert>
            <CircleAlert aria-hidden />
            <AlertTitle>{texts.zoneStatus.failed}</AlertTitle>
            <AlertDescription>{texts.zoneStatus.unknown}</AlertDescription>
          </Alert>
          <Button variant="outline" onClick={onRetry}>
            {texts.zoneStatus.retry}
          </Button>
        </div>
      );
    case "ready": {
      const { byId, clockGapMilliseconds } = state.statuses;
      const status = byId.get(zone.id);
      return status ? (
        <OpenZoneState
          zone={zone}
          status={status}
          clockGapMilliseconds={clockGapMilliseconds}
        />
      ) : (
        <LockedNotice />
      );
    }
  }
}

/** L'heure du téléphone, relue régulièrement pour que l'ancienneté avance. */
function usePhoneTime() {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(Date.now());
    }, CLOCK_STEP_MILLISECONDS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return time;
}

type OpenZoneStateProps = {
  zone: Zone;
  status: ZoneStatus;
  clockGapMilliseconds: number;
};

function OpenZoneState(props: OpenZoneStateProps) {
  const { zone, status, clockGapMilliseconds } = props;
  const now = usePhoneTime() + clockGapMilliseconds;

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2 text-lg font-semibold">
        <ColorSample fills={[findStatusFill(status)]} />
        {status.isPartial
          ? texts.zoneStatus.partialOutage
          : texts.zoneStatus.states[status.state]}
      </p>
      <StateDetails status={status} now={now} />
      {zone.isExtended ? (
        <p className="text-sm text-muted-foreground">
          {texts.zoneStatus.extended}
        </p>
      ) : null}
      {zone.source === "provisional" ? (
        <p className="text-sm text-muted-foreground">
          {texts.zoneStatus.provisional}
        </p>
      ) : null}
    </div>
  );
}

function StateDetails({ status, now }: { status: ZoneStatus; now: number }) {
  const leading = findLeadingAnswer(status.state);
  if (!leading) {
    const { lastReport } = status;
    return (
      <>
        <p>
          {lastReport
            ? texts.zoneStatus.noRecentReport
            : texts.zoneStatus.noParticipant}
        </p>
        {lastReport ? <p>{describeLastReport(lastReport, now)}</p> : null}
        <p>{texts.zoneStatus.unknown}</p>
      </>
    );
  }

  const contrary = leading === "outage" ? "power" : "outage";
  return (
    <>
      <p>{describeAnswers(status[leading], now)}</p>
      {status.isReturnToConfirm ? (
        <p className="font-medium">{texts.zoneStatus.returnToConfirm}</p>
      ) : null}
      {status[contrary].count > 0 ? (
        <p>{describeContraryAnswers(contrary, status[contrary], now)}</p>
      ) : null}
    </>
  );
}
