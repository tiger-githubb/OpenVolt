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
        <p className="font-medium">{texts.homeZone.confirmQuestion}</p>
        <PanelTitle takesFocus>{zone.name}</PanelTitle>
        <p className="text-muted-foreground">{describePlace(zone)}</p>
      </div>
      {zone.kind === "prefecture" ? (
        <LockedNotice explanation={texts.homeZone.lockedExplanation} />
      ) : null}
      <div className="flex flex-col gap-2">
        <Button onClick={onConfirm}>{texts.homeZone.confirm}</Button>
        <Button variant="outline" onClick={onChooseAnother}>
          {texts.homeZone.chooseAnother}
        </Button>
      </div>
    </div>
  );
}
