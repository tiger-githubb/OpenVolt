import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { type ReactNode, useId } from "react";

import { useArrivalFocus } from "../arrival-focus";

type NoticeProps = {
  icon: ReactNode;
  title: string;
  takesFocus: boolean;
  children: ReactNode;
};

/** Un message lu en entier par un lecteur d'écran quand il reçoit le focus. */
export function Notice({ icon, title, takesFocus, children }: NoticeProps) {
  const id = useId();
  const ref = useArrivalFocus<HTMLDivElement>({ takesFocus });
  return (
    <Alert
      ref={ref}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      // Laisse voir l'état de la zone, au-dessus, quand le message arrive.
      className="scroll-mt-48 outline-none"
    >
      {icon}
      <AlertTitle id={`${id}-title`}>{title}</AlertTitle>
      <AlertDescription id={`${id}-text`}>{children}</AlertDescription>
    </Alert>
  );
}
