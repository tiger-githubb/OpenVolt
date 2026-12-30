import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";

import { PanelTitle } from "../panel-title";
import { describePlace, texts } from "../texts";
import { LockedNotice } from "../zone-status/locked-notice";

type ZoneConfirmationProps = {
  zone: Zone;
  onConfirm: () => void;
  onChooseAnother: () => void;
};

export function ZoneConfirmation(props: ZoneConfirmationProps) {
  const { zone, onConfirm, onChooseAnother } = props;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-muted-foreground">
          {texts.homeZone.confirmQuestion}
        </p>
        <PanelTitle takesFocus>{zone.name}</PanelTitle>
        <p className="text-muted-foreground">{describePlace(zone)}</p>
      </div>
      {zone.kind === "prefecture" ? <LockedNotice /> : null}
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onConfirm}>{texts.homeZone.confirm}</Button>
        <Button variant="outline" onClick={onChooseAnother}>
          {texts.homeZone.chooseAnother}
        </Button>
      </div>
    </div>
  );
}
