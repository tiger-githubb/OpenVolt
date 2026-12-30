import { Button } from "@openvolt/ui/components/button";
import { LoaderCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { texts } from "../texts";
import { loadMapShapes, type MapShapes } from "./contours";
import { createMapController, type MapController } from "./map-controller";
import { MapControls } from "./map-controls";
import { MapDrawing } from "./map-drawing";
import { createLabelPlacer } from "./map-labels";
import { MapNames, orderLabels } from "./map-names";
import { MapSources } from "./map-sources";

type LoadingState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; shapes: MapShapes };

/**
 * La carte. Elle remplit son parent positionné, mais centre ce qu'elle montre
 * dans sa propre place : le reste est caché par le panneau.
 */
export function ZoneMap() {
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
    return <InteractiveMap shapes={state.shapes} />;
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

function InteractiveMap({ shapes }: { shapes: MapShapes }) {
  const surfaceRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef<SVGGElement>(null);
  const labelsRef = useRef<SVGGElement>(null);
  const freeAreaRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<MapController>(null);
  const [isOverview, setIsOverview] = useState(false);
  const labels = useMemo(() => orderLabels(shapes), [shapes]);

  useEffect(() => {
    const surface = surfaceRef.current;
    const drawing = drawingRef.current;
    const labelGroup = labelsRef.current;
    const freeArea = freeAreaRef.current;
    if (!surface || !drawing || !labelGroup || !freeArea) {
      return;
    }
    const labelPlacer = createLabelPlacer(labelGroup, labels);
    const controller = createMapController({
      surface,
      freeArea,
      onMove: (placement) => {
        const { x, y, scale } = placement;
        drawing.setAttribute(
          "transform",
          `translate(${x} ${y}) scale(${scale})`,
        );
        labelPlacer.place(placement);
      },
      onOverviewChange: setIsOverview,
    });
    controllerRef.current = controller;
    void document.fonts.ready.then(labelPlacer.measureAgain);
    return controller.destroy;
  }, [labels]);

  return (
    <>
      <svg
        ref={surfaceRef}
        role="application"
        aria-label={texts.map.name}
        aria-describedby="map-keyboard-help"
        tabIndex={0}
        data-overview={isOverview || undefined}
        className="group/map absolute inset-0 size-full cursor-grab touch-none -outline-offset-3 select-none focus-visible:outline-3 [&:not(:focus-visible)]:outline-none active:cursor-grabbing"
      >
        <g ref={drawingRef}>
          <MapDrawing shapes={shapes} />
        </g>
        <g ref={labelsRef}>
          <MapNames labels={labels} />
        </g>
      </svg>
      <p id="map-keyboard-help" className="sr-only">
        {texts.map.keyboardHelp}
      </p>
      <div className="pointer-events-none relative flex min-h-0 flex-1 flex-col">
        <div
          ref={freeAreaRef}
          className="flex min-h-0 flex-1 flex-col items-end justify-end"
        >
          <MapControls
            isOverview={isOverview}
            onZoomIn={() => controllerRef.current?.zoomIn()}
            onZoomOut={() => controllerRef.current?.zoomOut()}
            onToggleOverview={() =>
              controllerRef.current?.goTo(isOverview ? "lome" : "togo")
            }
          />
        </div>
        <MapSources />
      </div>
    </>
  );
}
