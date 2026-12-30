import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Lock } from "lucide-react";

import { texts } from "../texts";

export function LockedNotice({ explanation }: { explanation: string }) {
  return (
    // Une information de la fiche, pas une alerte à lire en priorité.
    <Alert role="note">
      <Lock aria-hidden />
      <AlertTitle>{texts.map.locked}</AlertTitle>
      <AlertDescription>{explanation}</AlertDescription>
    </Alert>
  );
}
