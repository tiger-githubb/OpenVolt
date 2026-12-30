import type { ZoneStatus } from "@openvolt/core/api";
import { listOutages } from "@openvolt/core/outages";
import { type Zone, zones } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@openvolt/ui/components/item";
import { Search } from "lucide-react";

import { useArrivalFocus } from "../arrival-focus";
import { SuspendedNotice } from "../report/report-panel";
import { describeOutage, texts } from "../texts";
import { ColorSample } from "../zone-status/color-sample";
import { findStatusFill } from "../zone-status/zone-fill";
import {
  FailedStatuses,
  LoadingStatuses,
} from "../zone-status/zone-state-summary";
import type {
  ZoneStatuses,
  ZoneStatusesState,
} from "../zone-status/zone-statuses";

type OutageListProps = {
  state: ZoneStatusesState;
  takesFocus: boolean;
  onRetry: () => void;
  onOpen: (zone: Zone) => void;
  onSearch: () => void;
};

/** L'onglet « En ce moment » : les zones coupées, à ouvrir une par une. */
export function OutageList(props: OutageListProps) {
  const { state, takesFocus, onRetry, onOpen, onSearch } = props;
  const titleRef = useArrivalFocus<HTMLHeadingElement>({ takesFocus });
  return (
    <>
      {/* L'onglet le dit déjà à l'écran. */}
      <h2 ref={titleRef} tabIndex={-1} className="sr-only">
        {texts.outages.title}
      </h2>
      <Button
        variant="outline"
        className="justify-start font-normal text-muted-foreground"
        onClick={onSearch}
      >
        <Search aria-hidden data-icon="inline-start" />
        {texts.outages.search}
      </Button>
      {state.status === "loading" ? <LoadingStatuses /> : null}
      {state.status === "failed" ? <FailedStatuses onRetry={onRetry} /> : null}
      {state.status === "ready" ? (
        <KnownOutages statuses={state.statuses} onOpen={onOpen} />
      ) : null}
    </>
  );
}

const ZONES_BY_ID = new Map(zones.map((zone) => [zone.id, zone]));

type KnownOutagesProps = {
  statuses: ZoneStatuses;
  onOpen: (zone: Zone) => void;
};

function KnownOutages({ statuses, onOpen }: KnownOutagesProps) {
  const outages = listOutages([...statuses.byId.values()]);

  return (
    <>
      {statuses.areReportsSuspended ? (
        <SuspendedNotice takesFocus={false} />
      ) : null}
      {outages.length === 0 ? (
        <div>
          <p className="font-medium">{texts.outages.none}</p>
          <p className="text-muted-foreground">
            {texts.outages.noneExplanation}
          </p>
        </div>
      ) : (
        <ul aria-label={texts.outages.list} className="-mx-3 flex flex-col">
          {outages.map((status) => {
            const zone = ZONES_BY_ID.get(status.id);
            // L'API peut connaître une zone ajoutée après le chargement de la page.
            return zone ? (
              <li key={zone.id}>
                <OutageItem
                  zone={zone}
                  status={status}
                  now={statuses.now}
                  onOpen={onOpen}
                />
              </li>
            ) : null;
          })}
        </ul>
      )}
    </>
  );
}

type OutageItemProps = {
  zone: Zone;
  status: ZoneStatus;
  now: number;
  onOpen: (zone: Zone) => void;
};

function OutageItem({ zone, status, now, onOpen }: OutageItemProps) {
  return (
    <Item
      render={<button type="button" />}
      onClick={() => {
        onOpen(zone);
      }}
    >
      <ItemMedia>
        <ColorSample fills={[findStatusFill(status)]} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{zone.name}</ItemTitle>
        <ItemDescription>{describeOutage(status, now)}</ItemDescription>
        {status.isReturnToConfirm ? (
          <ItemDescription>{texts.zoneStatus.returnToConfirm}</ItemDescription>
        ) : null}
      </ItemContent>
    </Item>
  );
}
