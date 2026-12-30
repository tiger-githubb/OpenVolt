import type { ReactNode } from "react";

import { useArrivalFocus } from "./arrival-focus";
import { BackButton } from "./back-button";

type PanelTitleProps = {
  children: ReactNode;
  /** Après un geste, annonce la nouvelle étape et y ramène le clavier. */
  takesFocus: boolean;
  onBack?: (() => void) | undefined;
  /** Une action discrète, au bout de la ligne. */
  action?: ReactNode;
};

export function PanelTitle(props: PanelTitleProps) {
  const { children, takesFocus, onBack, action } = props;
  const titleRef = useArrivalFocus<HTMLHeadingElement>({ takesFocus });

  return (
    <div className="flex items-center gap-1">
      {onBack ? <BackButton onClick={onBack} /> : null}
      <h2
        ref={titleRef}
        tabIndex={-1}
        className="text-xl font-semibold tracking-tight text-balance outline-none"
      >
        {children}
      </h2>
      {action}
    </div>
  );
}
