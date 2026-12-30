import { evaluateZone, type Report } from "@openvolt/core/confidence";

import { describeState } from "../texts";
import { ColorSample } from "../zone-status/color-sample";
import { findStatusFill } from "../zone-status/zone-fill";
import { howItWorksTexts } from "./how-it-works-texts";

/** L'heure exacte ne change rien ici : toutes les réponses sont récentes. */
const now = new Date(0);

/** À chaque étape, un téléphone de plus signale une absence de courant. */
const reports = howItWorksTexts.example.steps.map(({ time }): Report => ({
  phoneCode: time,
  answer: "outage",
  observedAt: now,
  receivedAt: now,
}));

/** L'état affiché est calculé par les vraies règles : il ne peut pas mentir. */
export function Example() {
  return (
    <ol className="flex flex-col divide-y rounded-lg border">
      {howItWorksTexts.example.steps.map(({ time, event }, index) => {
        const evaluation = evaluateZone(reports.slice(0, index + 1), now);
        return (
          <li key={time} className="flex flex-col gap-1 p-3">
            <p>
              <span className="font-medium">{time}.</span> {event}
            </p>
            <p className="flex items-center gap-2 font-semibold">
              <ColorSample fills={[findStatusFill(evaluation)]} />
              {describeState(evaluation)}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
