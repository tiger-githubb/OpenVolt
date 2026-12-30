import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { Pencil } from "lucide-react";
import type { ReactNode } from "react";

import { PanelTitle } from "../panel-title";
import { texts } from "../texts";
import { ZoneStateSummary } from "./zone-state-summary";
import type { ZoneStatusesState } from "./zone-statuses";

type ZoneSheetProps = {
  zone: Zone;
  state: ZoneStatusesState;
  takesFocus: boolean;
  onRetry: () => void;
  /** Depuis une autre zone que la sienne. */
  onBack: (() => void) | undefined;
  /** Seulement pour Ma zone. */
  onChange: (() => void) | undefined;
  /** Les actions possibles, toujours après l'état. */
  children: ReactNode;
};

/** La fiche d'une zone : son état, puis ce qu'on peut faire. */
export function ZoneSheet(props: ZoneSheetProps) {
  const { zone, state, takesFocus, onRetry, onBack, onChange, children } =
    props;
  return (
    <article className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <PanelTitle
          takesFocus={takesFocus}
          onBack={onBack}
          action={onChange ? <ChangeZoneButton onClick={onChange} /> : null}
        >
          {zone.name}
        </PanelTitle>
        <ZoneStateSummary zone={zone} state={state} onRetry={onRetry} />
      </div>
      {children}
    </article>
  );
}

function ChangeZoneButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={texts.homeZone.change}
      title={texts.homeZone.change}
      onClick={onClick}
    >
      <Pencil aria-hidden />
    </Button>
  );
}
