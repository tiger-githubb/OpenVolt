import type { Zone } from "@openvolt/core/zones";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";

import { texts } from "../texts";
import type { MapShapes } from "./contours";
import {
  createMapController,
  type MapController,
  type MapPlacement,
} from "./map-controller";
import { MapControls } from "./map-controls";
import { MapDrawing } from "./map-drawing";
import { createLabelPlacer } from "./map-labels";
import { MapNames, type MarkedZones, orderLabels } from "./map-names";
import { MapSources } from "./map-sources";
import { addSurroundings, LOME_BOUNDS, TOGO_BOUNDS } from "./view";

export type ZoneMapProps = MarkedZones & {
  /** Toucher une zone la propose, ou ouvre sa fiche. */
  onPick: (zone: Zone) => void;
  /** Chercher sa zone avec sa position. */
  onLocate: (() => void) | undefined;
  /** Pour ne voir que la carte. */
  areControlsHidden: boolean;
};

type LabelPlacer = ReturnType<typeof createLabelPlacer>;

export function InteractiveMap(props: ZoneMapProps & { shapes: MapShapes }) {
  const { shapes, statuses, homeZone, shownZone, onPick, areControlsHidden } =
    props;
  const surfaceRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef<SVGGElement>(null);
  const labelsRef = useRef<SVGGElement>(null);
  const freeAreaRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<MapController>(null);
  const labelPlacerRef = useRef<LabelPlacer>(null);
  const placementRef = useRef<MapPlacement>(null);
  const [isOverview, setIsOverview] = useState(false);
  const labels = useMemo(
    () => orderLabels(shapes, { statuses, homeZone, shownZone }),
    [shapes, statuses, homeZone, shownZone],
  );
  const shownShape = shapes.zones.find(({ zone }) => zone === shownZone);
  const homeShape = shapes.zones.find(({ zone }) => zone === homeZone);

  const findStart = useEffectEvent(() =>
    shownShape ? addSurroundings(shownShape.bounds) : LOME_BOUNDS,
  );
  const pickTarget = useEffectEvent((target: Element) => {
    const id = target.getAttribute("data-zone-id");
    const shape = shapes.zones.find(({ zone }) => zone.id === id);
    if (shape) {
      onPick(shape.zone);
    }
  });

  useEffect(() => {
    const surface = surfaceRef.current;
    const drawing = drawingRef.current;
    const freeArea = freeAreaRef.current;
    if (!surface || !drawing || !freeArea) {
      return;
    }
    const controller = createMapController({
      surface,
      freeArea,
      start: findStart(),
      onMove: (placement) => {
        const { x, y, scale } = placement;
        drawing.setAttribute(
          "transform",
          `translate(${x} ${y}) scale(${scale})`,
        );
        placementRef.current = placement;
        labelPlacerRef.current?.place(placement);
      },
      onOverviewChange: setIsOverview,
      onTap: (target) => {
        pickTarget(target);
      },
    });
    controllerRef.current = controller;
    return controller.destroy;
  }, []);

  useEffect(() => {
    if (!labelsRef.current) {
      return;
    }
    const labelPlacer = createLabelPlacer(labelsRef.current, labels);
    labelPlacerRef.current = labelPlacer;
    if (placementRef.current) {
      labelPlacer.place(placementRef.current);
    }
    // La police change la largeur des noms quand elle arrive.
    const { fonts } = document;
    fonts.addEventListener("loadingdone", labelPlacer.measureAgain);
    return () => {
      fonts.removeEventListener("loadingdone", labelPlacer.measureAgain);
    };
  }, [labels]);

  useEffect(() => {
    if (shownShape) {
      controllerRef.current?.goTo(addSurroundings(shownShape.bounds));
    }
  }, [shownShape]);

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
          <MapDrawing
            shapes={shapes}
            statuses={statuses}
            shownZone={shownZone}
          />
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
          {areControlsHidden ? null : (
            <MapControls
              onLocate={props.onLocate}
              isOverview={isOverview}
              onZoomIn={() => controllerRef.current?.zoomIn()}
              onZoomOut={() => controllerRef.current?.zoomOut()}
              onToggleOverview={() =>
                controllerRef.current?.goTo(
                  isOverview ? LOME_BOUNDS : TOGO_BOUNDS,
                )
              }
              onShowHome={
                homeShape
                  ? () =>
                      controllerRef.current?.goTo(
                        addSurroundings(homeShape.bounds),
                      )
                  : undefined
              }
            />
          )}
        </div>
        <MapSources />
      </div>
    </>
  );
}
