import { Button } from "@openvolt/ui/components/button";
import {
  LocateFixed,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Plus,
} from "lucide-react";

import { texts } from "../texts";
import { ThemeButton } from "../theme";

type MapControlsProps = {
  isOverview: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleOverview: () => void;
  /** Absent tant que la personne n'a pas défini sa zone. */
  onShowHome: (() => void) | undefined;
  /** Absent quand le panneau propose déjà la position. */
  onLocate: (() => void) | undefined;
};

export function MapControls(props: MapControlsProps) {
  const { isOverview, onZoomIn, onZoomOut, onToggleOverview } = props;
  const { onShowHome, onLocate } = props;
  const overviewName = isOverview ? texts.map.backToLome : texts.map.showTogo;
  return (
    <div className="pointer-events-auto m-3 grid rounded-xl bg-card p-0.5 shadow-lg ring-1 ring-foreground/10">
      <ThemeButton />
      <Button
        variant="ghost"
        size="icon"
        // Sur téléphone, on zoome avec deux doigts.
        className="max-sm:hidden"
        aria-label={texts.map.zoomIn}
        onClick={onZoomIn}
      >
        <Plus aria-hidden className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="max-sm:hidden"
        aria-label={texts.map.zoomOut}
        onClick={onZoomOut}
      >
        <Minus aria-hidden className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={overviewName}
        title={overviewName}
        onClick={onToggleOverview}
      >
        {isOverview ? (
          <Minimize aria-hidden className="size-5" />
        ) : (
          <Maximize aria-hidden className="size-5" />
        )}
      </Button>
      {onShowHome ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={texts.map.showHome}
          title={texts.map.showHome}
          onClick={onShowHome}
        >
          <MapPin aria-hidden className="size-5" />
        </Button>
      ) : null}
      {onLocate ? (
        <Button
          size="icon"
          aria-label={texts.homeZone.locate}
          title={texts.homeZone.locate}
          onClick={onLocate}
        >
          <LocateFixed aria-hidden className="size-5" />
        </Button>
      ) : null}
    </div>
  );
}
