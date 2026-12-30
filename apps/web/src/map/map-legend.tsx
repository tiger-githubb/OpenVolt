import type { ZoneState } from "@openvolt/core/confidence";
import { ChevronDown, Lock } from "lucide-react";

import { texts } from "../texts";
import { ColorSample } from "../zone-status/color-sample";
import { STATE_FILLS } from "../zone-status/zone-fill";

const STATES: ZoneState[] = [
  "outage_unconfirmed",
  "outage_likely",
  "power_unconfirmed",
  "power_available",
  "no_information",
];

const ROW_CLASSES = "grid grid-cols-[3rem_1fr] items-center gap-2";

/** Fermée au départ : sur téléphone, elle cacherait la carte. */
export function MapLegend() {
  return (
    <details className="group/legend text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg font-medium outline-offset-2 focus-visible:outline-3">
        {texts.legend.title}
        <ChevronDown
          aria-hidden
          className="size-4 group-open/legend:rotate-180"
        />
      </summary>
      <ul aria-label={texts.legend.name} className="flex flex-col gap-2 pb-2">
        {STATES.map((state) => (
          <li key={state} className={ROW_CLASSES}>
            <ColorSample fills={STATE_FILLS[state]} />
            {texts.zoneStatus.states[state]}
          </li>
        ))}
        <li className={ROW_CLASSES}>
          <span className="flex h-4 w-6 items-center justify-center rounded-sm bg-map-locked">
            <Lock aria-hidden className="size-3" />
          </span>
          {texts.map.locked}
        </li>
        <li className={ROW_CLASSES}>
          <svg aria-hidden viewBox="0 0 24 16" className="h-4 w-6">
            <rect
              x={1}
              y={1}
              width={22}
              height={14}
              rx={3}
              strokeDasharray="4 3"
              className="fill-map-zone stroke-map-provisional"
            />
          </svg>
          {texts.map.provisionalLimits}
        </li>
      </ul>
      <p className="text-muted-foreground">{texts.legend.shades}</p>
    </details>
  );
}
