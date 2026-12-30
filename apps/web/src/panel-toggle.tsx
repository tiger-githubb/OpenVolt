import { Button } from "@openvolt/ui/components/button";
import { ChevronDown, ChevronUp, PanelLeftClose } from "lucide-react";
import type { ReactNode } from "react";

import { useArrivalFocus } from "./arrival-focus";
import { texts } from "./texts";

type HidePanelButtonProps = {
  /** Le panneau vient d'être rouvert : le clavier reprend ici. */
  takesFocus: boolean;
  onHide: () => void;
};

export function HidePanelButton({ takesFocus, onHide }: HidePanelButtonProps) {
  const ref = useArrivalFocus<HTMLButtonElement>({ takesFocus });
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className="-mr-2"
      aria-label={texts.panel.hide}
      title={texts.panel.hide}
      onClick={onHide}
    >
      <ChevronDown aria-hidden className="size-5 sm:hidden" />
      <PanelLeftClose aria-hidden className="size-5 max-sm:hidden" />
    </Button>
  );
}

type ShowPanelButtonProps = {
  /** Ce que le panneau contient, pour le reconnaître une fois caché. */
  content: string;
  icon: ReactNode;
  onShow: () => void;
};

/** Seul élément posé sur la carte quand le panneau est caché. */
export function ShowPanelButton(props: ShowPanelButtonProps) {
  const { content, icon, onShow } = props;
  const ref = useArrivalFocus<HTMLButtonElement>({ takesFocus: true });
  return (
    <Button
      ref={ref}
      variant="outline"
      className="absolute bottom-11 left-1/2 z-10 -translate-x-1/2 rounded-full shadow-lg active:not-aria-[haspopup]:translate-y-0 sm:top-4 sm:bottom-auto sm:left-4 sm:translate-x-0"
      aria-label={texts.panel.show(content)}
      onClick={onShow}
    >
      {icon}
      {content}
      <ChevronUp aria-hidden className="sm:hidden" />
    </Button>
  );
}
