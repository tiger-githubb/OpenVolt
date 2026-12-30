import type { Zone } from "@openvolt/core/zones";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, LoaderCircle, LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { texts } from "../texts";
import { locateZone, type PositionProblem } from "./locate-zone";

export function PositionChoice({
  onChoose,
}: {
  onChoose: (zone: Zone) => void;
}) {
  const [status, setStatus] = useState<"idle" | "locating" | PositionProblem>(
    "idle",
  );
  const isShown = useRef(false);

  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);

  const locate = async () => {
    setStatus("locating");
    const result = await locateZone();
    // La personne a pu choisir autrement pendant l'attente.
    if (!isShown.current) {
      return;
    }
    if (result.status === "found") {
      onChoose(result.zone);
    } else {
      setStatus(result.status);
    }
  };

  const isLocating = status === "locating";
  const problem =
    status === "idle" || status === "locating"
      ? undefined
      : texts.homeZone.positionProblems[status];

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        disabled={isLocating}
        focusableWhenDisabled
        onClick={() => void locate()}
      >
        {isLocating ? (
          <LoaderCircle
            aria-hidden
            data-icon="inline-start"
            className="animate-spin"
          />
        ) : (
          <LocateFixed aria-hidden data-icon="inline-start" />
        )}
        {isLocating ? texts.homeZone.locating : texts.homeZone.locate}
      </Button>
      {problem ? (
        <Alert>
          <CircleAlert aria-hidden />
          <AlertTitle>{problem.title}</AlertTitle>
          <AlertDescription>{problem.advice}</AlertDescription>
        </Alert>
      ) : (
        <p className="text-center text-sm text-muted-foreground">
          {texts.homeZone.positionPrivacy}
        </p>
      )}
    </div>
  );
}
