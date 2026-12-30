import { Button } from "@openvolt/ui/components/button";
import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { texts } from "../texts";
import { loadMapShapes, type MapShapes } from "./contours";
import { InteractiveMap, type ZoneMapProps } from "./interactive-map";
import { MapSources } from "./map-sources";

type LoadingState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; shapes: MapShapes };

/**
 * La carte. Elle remplit son parent positionné, mais centre ce qu'elle montre
 * dans sa propre place : le reste est caché par le panneau.
 */
export function ZoneMap(props: ZoneMapProps) {
  const [state, setState] = useState<LoadingState>({ status: "loading" });
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    let isCurrent = true;
    const finish = (result: LoadingState) => {
      if (isCurrent) {
        setState(result);
      }
    };
    loadMapShapes().then(
      (shapes) => {
        finish({ status: "ready", shapes });
      },
      () => {
        finish({ status: "failed" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt(attempt + 1);
  };

  if (state.status === "ready") {
    return <InteractiveMap shapes={state.shapes} {...props} />;
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="status"
        className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center"
      >
        {state.status === "loading" ? (
          <p className="flex items-center gap-2">
            <LoaderCircle aria-hidden className="size-4 animate-spin" />
            {texts.map.loading}
          </p>
        ) : (
          <>
            <p>{texts.map.failed}</p>
            <Button variant="outline" onClick={retry}>
              {texts.map.retry}
            </Button>
          </>
        )}
      </div>
      <MapSources />
    </div>
  );
}
