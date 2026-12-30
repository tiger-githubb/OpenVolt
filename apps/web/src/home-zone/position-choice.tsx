import type { Zone } from "@openvolt/core/zones";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, LocateFixed } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { LoadingIcon } from "../loading-icon";
import { texts } from "../texts";
import { locateZone, type LocationResult } from "./locate-zone";

type Status = { status: "idle" | "locating" } | LocationResult;

/** Ce qu'on explique quand la position ne suffit pas à trouver la zone. */
function describeProblem(result: Status) {
  switch (result.status) {
    case "idle":
    case "locating":
    case "found":
      return undefined;
    case "nearby": {
      const { title, advice } = texts.homeZone.nearby;
      return { title, advice: advice(result.zone.name) };
    }
    case "denied":
    case "unavailable":
    case "outside":
      return texts.homeZone.positionProblems[result.status];
  }
}

/** Une recherche lancée depuis la carte. Le numéro distingue deux essais. */
export type PositionSearch = { id: number; result: Promise<LocationResult> };

type PositionChoiceProps = {
  /** La recherche déjà lancée par le bouton de la carte. */
  search: PositionSearch | undefined;
  onChoose: (zone: Zone) => void;
};

export function PositionChoice({ search, onChoose }: PositionChoiceProps) {
  const [result, setResult] = useState<Status>({
    status: search ? "locating" : "idle",
  });
  const isShown = useRef(false);

  const showResult = (location: LocationResult) => {
    // La personne a pu choisir autrement pendant l'attente.
    if (!isShown.current) {
      return;
    }
    if (location.status === "found") {
      onChoose(location.zone);
    } else {
      setResult(location);
    }
  };
  const showFirstResult = useEffectEvent(showResult);

  useEffect(() => {
    isShown.current = true;
    return () => {
      isShown.current = false;
    };
  }, []);

  useEffect(() => {
    void search?.result.then((location) => {
      showFirstResult(location);
    });
  }, [search]);

  const isLocating = result.status === "locating";
  const problem = describeProblem(result);

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="outline"
        disabled={isLocating}
        focusableWhenDisabled
        onClick={() => {
          setResult({ status: "locating" });
          void locateZone().then(showResult);
        }}
      >
        {isLocating ? (
          <LoadingIcon data-icon="inline-start" />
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
      {result.status === "nearby" ? (
        <Button
          onClick={() => {
            onChoose(result.zone);
          }}
        >
          {texts.homeZone.nearby.show(result.zone.name)}
        </Button>
      ) : null}
    </div>
  );
}
