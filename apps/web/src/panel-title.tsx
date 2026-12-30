import type { ReactNode } from "react";

import { useArrivalFocus } from "./arrival-focus";

type PanelTitleProps = {
  children: ReactNode;
  /** Après un geste, annonce la nouvelle étape et y ramène le clavier. */
  takesFocus: boolean;
};

export function PanelTitle({ children, takesFocus }: PanelTitleProps) {
  const titleRef = useArrivalFocus<HTMLHeadingElement>({ takesFocus });

  return (
    <h2
      ref={titleRef}
      tabIndex={-1}
      className="text-xl font-semibold tracking-tight text-balance outline-none"
    >
      {children}
    </h2>
  );
}
