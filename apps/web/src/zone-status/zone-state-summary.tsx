import type { ZoneStatus } from "@openvolt/core/api";
import { findLeadingAnswer } from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert } from "lucide-react";

import { LoadingIcon } from "../loading-icon";
import {
  describeAnswers,
  describeContraryAnswers,
  describeLastReport,
  texts,
} from "../texts";
import { ColorSample } from "./color-sample";
import { LockedNotice } from "./locked-notice";
import { usePhoneTime } from "./phone-time";
import { findStatusFill, isLocked } from "./zone-fill";
import type { ZoneStatusesState } from "./zone-statuses";

type ZoneStateSummaryProps = {
  zone: Zone;
  state: ZoneStatusesState;
  onRetry: () => void;
};

/** L'état d'une zone, ou la raison pour laquelle il n'est pas affiché. */
export function ZoneStateSummary(props: ZoneStateSummaryProps) {
  const { zone, state, onRetry } = props;
  const statuses = state.status === "ready" ? state.statuses : undefined;
  const status = statuses?.byId.get(zone.id);

  if (statuses && status) {
    return (
      <OpenZoneState
        zone={zone}
        status={status}
        clockGapMilliseconds={statuses.clockGapMilliseconds}
      />
    );
  }
  // Une préfecture est verrouillée, même si l'API ne répond pas.
  const isZoneLocked = isLocked(zone, statuses?.byId);
  return (
    <>
      {isZoneLocked ? (
        <LockedNotice explanation={texts.zoneStatus.lockedExplanation} />
      ) : null}
      {state.status === "loading" && !isZoneLocked ? (
        <p role="status" className="flex items-center gap-2">
          <LoadingIcon />
          {texts.zoneStatus.loading}
        </p>
      ) : null}
      {/* Utile aussi à une zone verrouillée : la carte n'a pas ses couleurs. */}
      {state.status === "failed" ? <FailedLoading onRetry={onRetry} /> : null}
    </>
  );
}

function FailedLoading({ onRetry }: { onRetry: () => void }) {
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
}

type OpenZoneStateSummaryProps = {
  zone: Zone;
  status: ZoneStatus;
  clockGapMilliseconds: number;
};

function OpenZoneState(props: OpenZoneStateSummaryProps) {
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
