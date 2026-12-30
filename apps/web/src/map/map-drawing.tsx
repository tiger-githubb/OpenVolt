import type { Zone } from "@openvolt/core/zones";

import {
  findStatusFill,
  isLocked,
  type KnownStatuses,
} from "../zone-status/zone-fill";
import type { MapShapes } from "./contours";

// De loin, les limites des petites zones se confondent : elles sont masquées.
const OUTLINE_CLASSES = {
  prefecture: "stroke-map-outline",
  local: "stroke-map-outline group-data-overview/map:stroke-none",
  // Leurs limites sont dessinées à part, en pointillés.
  provisional: "",
};

function findOutline({ kind, source }: Zone) {
  return OUTLINE_CLASSES[source === "provisional" ? source : kind];
}

function findFill(zone: Zone, statuses: KnownStatuses) {
  if (isLocked(zone, statuses)) {
    return "fill-map-locked";
  }
  const status = statuses?.get(zone.id);
  return status ? findStatusFill(status) : "fill-map-zone";
}

export function MapDrawing({
  shapes: { zones, layers },
  statuses,
  shownZone,
}: {
  shapes: MapShapes;
  statuses: KnownStatuses;
  shownZone: Zone | undefined;
}) {
  return (
    <g className="*:[vector-effect:non-scaling-stroke]" strokeLinejoin="round">
      <path d={layers.city} className="fill-map-zone" />
      {zones.map(({ zone, path }) => (
        <path
          key={zone.id}
          data-zone-id={zone.id}
          d={path}
          className={`${findFill(zone, statuses)} ${findOutline(zone)}`}
        />
      ))}
      <path
        d={layers.limits}
        className="fill-none stroke-map-provisional group-data-overview/map:hidden"
        strokeDasharray="4 3"
      />
      <path d={layers.water} className="fill-map-water" />
      <path d={layers.sea} className="fill-map-water" />
      <path
        d={zones.find(({ zone }) => zone === shownZone)?.path}
        className="pointer-events-none fill-none stroke-foreground stroke-3"
      />
    </g>
  );
}
