import { Button } from "@openvolt/ui/components/button";
import { MapPinned, Maximize, Minus, Plus } from "lucide-react";

import { texts } from "../texts";

type MapControlsProps = {
  isOverview: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onToggleOverview: () => void;
};

export function MapControls(props: MapControlsProps) {
  const { isOverview, onZoomIn, onZoomOut, onToggleOverview } = props;
  const overviewName = isOverview ? texts.map.backToLome : texts.map.showTogo;
  return (
    <div className="pointer-events-auto m-3 flex flex-col rounded-xl bg-card p-0.5 shadow-lg ring-1 ring-foreground/10">
      <Button
        variant="ghost"
        size="icon"
        aria-label={texts.map.zoomIn}
        onClick={onZoomIn}
      >
        <Plus aria-hidden className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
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
          <MapPinned aria-hidden className="size-5" />
        ) : (
          <Maximize aria-hidden className="size-5" />
        )}
      </Button>
    </div>
  );
}
