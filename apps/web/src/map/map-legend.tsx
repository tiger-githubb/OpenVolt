import { Lock } from "lucide-react";

import { texts } from "../texts";

export function MapLegend() {
  return (
    <ul className="flex flex-col gap-2 text-sm">
      <li className="flex items-center gap-2">
        <svg aria-hidden viewBox="0 0 24 16" className="h-4 w-6 shrink-0">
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
      <li className="flex items-center gap-2">
        <span className="flex h-4 w-6 shrink-0 items-center justify-center rounded-sm bg-map-locked">
          <Lock aria-hidden className="size-3" />
        </span>
        {texts.map.locked}
      </li>
    </ul>
  );
}
