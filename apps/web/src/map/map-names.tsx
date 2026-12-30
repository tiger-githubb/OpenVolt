import type { Zone } from "@openvolt/core/zones";
import { Lock, MapPin } from "lucide-react";

import { texts } from "../texts";
import { isLocked, type KnownStatuses } from "../zone-status/zone-fill";
import type { MapShapes, ZoneShape } from "./contours";
import type { MapLabel } from "./map-labels";
import { surroundingLabels } from "./surroundings";

export type MarkedZones = {
  statuses: KnownStatuses;
  /** Ma zone, repérée par un marqueur. */
  homeZone: Zone | null | undefined;
  /** La zone présentée dans le panneau. */
  shownZone: Zone | undefined;
};

/** Ma zone passe d'abord : l'autre est déjà nommée dans le panneau. */
function findRank({ zone }: ZoneShape, marked: MarkedZones) {
  if (zone === marked.homeZone) {
    return 0;
  }
  return zone === marked.shownZone ? 1 : 2;
}

function measureWidth({ bounds }: ZoneShape) {
  return bounds.right - bounds.left;
}

function toLabel(shape: ZoneShape, marked: MarkedZones): MapLabel {
  const { zone, label } = shape;
  const isHome = zone === marked.homeZone;
  const isMarked = isHome || zone === marked.shownZone;
  const lock = isLocked(zone, marked.statuses) ? "lock" : undefined;
  return {
    key: zone.id,
    text: zone.name,
    tone: lock ? "locked" : "zone",
    icon: isHome ? "home" : lock,
    // Le nom d'une zone repérée s'affiche même s'il dépasse d'elle.
    room: isMarked ? Infinity : measureWidth(shape),
    ...label,
  };
}

/** Les zones repérées, puis les plus grandes : leur nom situe les autres. */
export function orderLabels(
  { zones }: MapShapes,
  marked: MarkedZones,
): MapLabel[] {
  return [
    ...[...zones]
      .sort(
        (first, second) =>
          findRank(first, marked) - findRank(second, marked) ||
          measureWidth(second) - measureWidth(first),
      )
      .map((shape) => toLabel(shape, marked)),
    ...surroundingLabels,
  ];
}

/** Écrit tous les noms, cachés. `createLabelPlacer` montre ceux qui tiennent. */
export function MapNames({ labels }: { labels: MapLabel[] }) {
  return labels.map((label) => <MapName key={label.key} label={label} />);
}

const LABEL_CLASSES = {
  zone: "text-xs font-medium fill-foreground stroke-map-zone",
  locked: "text-xs font-medium fill-foreground stroke-map-locked",
  surroundings: "text-sm font-medium fill-map-surroundings stroke-none",
};

function MapName({ label }: { label: MapLabel }) {
  return (
    <g visibility="hidden" className="pointer-events-none">
      {label.icon === "lock" ? (
        <Lock aria-hidden x={-6} y={-22} width={12} height={12} />
      ) : null}
      {label.icon === "home" ? (
        <MapPin
          role="img"
          aria-label={texts.map.homeMarker(label.text)}
          x={-15}
          y={-40}
          width={30}
          height={30}
          className="fill-primary stroke-primary-foreground"
        />
      ) : null}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        strokeWidth={3}
        strokeLinejoin="round"
        className={`[paint-order:stroke] ${LABEL_CLASSES[label.tone]}`}
      >
        {label.text}
      </text>
    </g>
  );
}
