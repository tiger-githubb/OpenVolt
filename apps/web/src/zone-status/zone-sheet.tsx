import type { Zone } from "@openvolt/core/zones";
import { MapPin } from "lucide-react";
import type { ReactNode } from "react";

import { PanelTitle } from "../panel-title";
import { describePlace, texts } from "../texts";
import { ZoneStateSummary } from "./zone-state-summary";
import type { ZoneStatusesState } from "./zone-statuses";

type ZoneSheetProps = {
  zone: Zone;
  isHome: boolean;
  state: ZoneStatusesState;
  takesFocus: boolean;
  onRetry: () => void;
  /** Les actions possibles, toujours après l'état. */
  children: ReactNode;
};

/** La fiche d'une zone : son état, puis ce qu'on peut faire. */
export function ZoneSheet(props: ZoneSheetProps) {
  const { zone, isHome, state, takesFocus, onRetry, children } = props;
  return (
    <article className="flex flex-col gap-4">
      <div>
        <p className="flex items-center gap-1.5 font-medium">
          {isHome ? <MapPin aria-hidden className="size-4" /> : null}
          {isHome ? texts.homeZone.name : texts.zoneStatus.otherZone}
        </p>
        <PanelTitle takesFocus={takesFocus}>{zone.name}</PanelTitle>
        <p className="text-muted-foreground">{describePlace(zone)}</p>
      </div>
      <ZoneStateSummary zone={zone} state={state} onRetry={onRetry} />
      {children}
    </article>
  );
}
