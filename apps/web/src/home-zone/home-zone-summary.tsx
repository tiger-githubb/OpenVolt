import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { MapPin } from "lucide-react";

import { describePlace, texts } from "../texts";
import { LockedNotice } from "./locked-notice";
import { PanelTitle } from "./panel-title";

type HomeZoneSummaryProps = {
  zone: Zone;
  takesFocus: boolean;
  onChange: () => void;
};

export function HomeZoneSummary(props: HomeZoneSummaryProps) {
  const { zone, takesFocus, onChange } = props;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="flex items-center gap-1.5 font-medium">
          <MapPin aria-hidden className="size-4" />
          {texts.homeZone.name}
        </p>
        <PanelTitle takesFocus={takesFocus}>{zone.name}</PanelTitle>
        <p className="text-muted-foreground">{describePlace(zone)}</p>
      </div>
      {zone.kind === "prefecture" ? <LockedNotice /> : null}
      <Button variant="outline" onClick={onChange}>
        {texts.homeZone.change}
      </Button>
    </div>
  );
}
