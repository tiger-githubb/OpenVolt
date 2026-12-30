import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { type ReactNode, useId } from "react";

import { useArrivalFocus } from "../arrival-focus";

type NoticeProps = {
  icon: ReactNode;
  title: string;
  takesFocus: boolean;
  /** Un petit bouton, à droite du titre. */
  action?: ReactNode;
  children?: ReactNode;
};

/** Un message lu en entier par un lecteur d'écran quand il reçoit le focus. */
export function Notice({
  icon,
  title,
  takesFocus,
  action,
  children,
}: NoticeProps) {
  const id = useId();
  const ref = useArrivalFocus<HTMLDivElement>({ takesFocus });
  return (
    <Alert
      ref={ref}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      aria-describedby={children ? `${id}-text` : undefined}
      // Laisse voir l'état de la zone, au-dessus, quand le message arrive.
      className="scroll-mt-48 outline-none"
    >
      {icon}
      <AlertTitle id={`${id}-title`}>{title}</AlertTitle>
      {children ? (
        <AlertDescription id={`${id}-text`}>{children}</AlertDescription>
      ) : null}
      {action ? (
        <AlertAction className="top-1/2 -translate-y-1/2">{action}</AlertAction>
      ) : null}
    </Alert>
  );
}
