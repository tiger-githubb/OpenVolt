import { MILLISECONDS_PER_MINUTE } from "@openvolt/core/confidence";
import { CloudOff } from "lucide-react";

import { describeDataAge } from "../texts";
import type { ZoneStatusesState } from "./zone-statuses";

/** Plus que le délai entre deux mises à jour, cache du serveur compris. */
const OUTDATED_AFTER_MINUTES = 5;

/** Prévient seulement si les états affichés sont anciens. Un lecteur d'écran ne l'annonce pas. */
export function DataAge({ state }: { state: ZoneStatusesState }) {
  if (state.status !== "ready") {
    return null;
  }
  const { calculatedAt, now, hasRefreshFailed } = state.statuses;
  const time = Date.parse(calculatedAt);
  const isOutdated =
    hasRefreshFailed ||
    now - time > OUTDATED_AFTER_MINUTES * MILLISECONDS_PER_MINUTE;

  if (!isOutdated) {
    return null;
  }
  return (
    <p className="flex items-start gap-1.5 text-sm">
      <CloudOff aria-hidden className="mt-0.5 size-4 shrink-0" />
      {describeDataAge(time, now)}
    </p>
  );
}
