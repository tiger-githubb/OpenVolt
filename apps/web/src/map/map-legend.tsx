import type { ZoneState } from "@openvolt/core/confidence";
import { ChevronDown, Lock } from "lucide-react";

import { texts } from "../texts";
import { ColorSample } from "../zone-status/color-sample";
import { NO_OUTAGE_FILL, STATE_FILLS } from "../zone-status/zone-fill";

const STATES: ZoneState[] = [
  "outage_unconfirmed",
  "outage_likely",
  "power_unconfirmed",
  "power_available",
  "no_information",
];

const REPOSITORY_URL = "https://github.com/tiger-githubb/OpenVolt";

const ROW_CLASSES = "grid grid-cols-[3rem_1fr] items-center gap-2";

/** La légende et ce qu'il faut savoir d'Ezo, fermées au départ. */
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
        <li className={ROW_CLASSES}>
          <ColorSample fills={[NO_OUTAGE_FILL]} />
          {texts.zoneStatus.noOutage}
        </li>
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
      <div className="flex flex-col gap-1 text-muted-foreground">
        <p>{texts.legend.shades}</p>
        <p>{texts.legend.outlines}</p>
        <p>{texts.home.independence}</p>
        <a href={REPOSITORY_URL} className="underline underline-offset-2">
          {texts.home.projectLink}
        </a>
      </div>
    </details>
  );
}
