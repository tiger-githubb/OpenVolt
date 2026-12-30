import { Lock } from "lucide-react";

import type { MapShapes } from "./contours";
import type { MapLabel } from "./map-labels";
import { surroundingLabels } from "./surroundings";

/** Les plus grandes zones d'abord : leur nom situe les autres. */
export function orderLabels({ zones }: MapShapes): MapLabel[] {
  const zoneLabels = zones.map(({ zone, label, width }): MapLabel => ({
    key: zone.id,
    text: zone.name,
    tone: zone.kind === "local" ? "zone" : "prefecture",
    room: width,
    ...label,
  }));
  return [
    ...zoneLabels.sort((first, second) => second.room - first.room),
    ...surroundingLabels,
  ];
}

/** Écrit tous les noms, cachés. `createLabelPlacer` montre ceux qui tiennent. */
export function MapNames({ labels }: { labels: MapLabel[] }) {
  return labels.map((label) => <MapName key={label.key} label={label} />);
}

const LABEL_CLASSES = {
  zone: "text-xs font-medium fill-foreground stroke-map-zone",
  prefecture: "text-xs font-medium fill-foreground stroke-map-locked",
  surroundings: "text-sm font-medium fill-map-surroundings stroke-none",
};

function MapName({ label }: { label: MapLabel }) {
  return (
    <g visibility="hidden" className="pointer-events-none">
      {label.tone === "prefecture" ? (
        <Lock aria-hidden x={-6} y={-22} width={12} height={12} />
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
