import type { ZoneStatus } from "@openvolt/core/api";
import { findLeadingAnswer, type ZoneState } from "@openvolt/core/confidence";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";

import { describeAnswers, describeContraryAnswers, texts } from "../texts";
import { ColorSample } from "../zone-status/color-sample";
import { findStatusFill } from "../zone-status/zone-fill";
import { dashboardTexts } from "./dashboard-texts";
import { findZoneName } from "./find-zone";

/** Les coupures d'abord, puis le reste. */
const STATE_ORDER: ZoneState[] = [
  "outage_likely",
  "outage_unconfirmed",
  "power_unconfirmed",
  "power_available",
  "no_information",
];

type ZoneStateListProps = { statuses: ZoneStatus[]; now: number };

export function ZoneStateList({ statuses, now }: ZoneStateListProps) {
  const known = STATE_ORDER.flatMap((state) =>
    statuses.filter(
      (status) => status.state === state && state !== "no_information",
    ),
  );
  const silent = statuses.filter(({ state }) => state === "no_information");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="etat-des-zones">{dashboardTexts.zones.title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {known.length === 0 ? (
          <p>{dashboardTexts.zones.none}</p>
        ) : (
          <ul
            aria-labelledby="etat-des-zones"
            className="flex flex-col divide-y"
          >
            {known.map((status) => (
              <ZoneRow key={status.id} status={status} now={now} />
            ))}
          </ul>
        )}
        {silent.length > 0 ? (
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center rounded-lg font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring">
              {dashboardTexts.zones.silent(silent.length)}
            </summary>
            <p className="text-muted-foreground">
              {silent.map(({ id }) => findZoneName(id).name).join(", ")}
            </p>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ZoneRow({ status, now }: { status: ZoneStatus; now: number }) {
  const { name, prefecture } = findZoneName(status.id);
  const leading = findLeadingAnswer(status.state);
  const contrary = leading === "outage" ? "power" : "outage";

  return (
    <li className="flex flex-col gap-1 py-3">
      <p className="font-medium">
        {name}{" "}
        <span className="font-normal text-muted-foreground">{prefecture}</span>
      </p>
      <p className="flex items-center gap-2">
        <ColorSample fills={[findStatusFill(status)]} />
        {status.isPartial
          ? texts.zoneStatus.partialOutage
          : texts.zoneStatus.states[status.state]}
      </p>
      <p className="text-sm text-muted-foreground">
        {leading ? describeAnswers(status[leading], now) : null}
        {status[contrary].count > 0
          ? `. ${describeContraryAnswers(contrary, status[contrary], now)}`
          : null}
      </p>
    </li>
  );
}
