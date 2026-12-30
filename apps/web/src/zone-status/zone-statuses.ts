import {
  type ZoneStatus,
  type ZoneStatusList,
  zoneStatusListSchema,
} from "@openvolt/core/api";
import { useEffect, useState } from "react";

const LOADING_TIMEOUT_MILLISECONDS = 20_000;

export type ZoneStatuses = {
  /** Une zone absente n'est pas encore ouverte. */
  byId: ReadonlyMap<string, ZoneStatus>;
  /** À ajouter à l'heure du téléphone, souvent mal réglée, pour avoir celle du serveur. */
  clockGapMilliseconds: number;
};

export type ZoneStatusesState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; statuses: ZoneStatuses };

async function fetchZoneStatuses(): Promise<ZoneStatusList> {
  const response = await fetch("/v1/zones/status", {
    signal: AbortSignal.timeout(LOADING_TIMEOUT_MILLISECONDS),
  });
  if (!response.ok) {
    throw new Error(`État des zones indisponible (${response.status})`);
  }
  return zoneStatusListSchema.parse(await response.json());
}

/** Rien n'est demandé tant que `isEnabled` est faux. */
export function useZoneStatuses(isEnabled: boolean) {
  const [state, setState] = useState<ZoneStatusesState>({ status: "loading" });
  const [attempt, setAttempt] = useState(1);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    let isCurrent = true;
    const finish = (result: ZoneStatusesState) => {
      if (isCurrent) {
        setState(result);
      }
    };
    fetchZoneStatuses().then(
      ({ calculatedAt, zones }) => {
        const statuses = {
          byId: new Map(zones.map((zone) => [zone.id, zone])),
          clockGapMilliseconds: Date.parse(calculatedAt) - Date.now(),
        };
        finish({ status: "ready", statuses });
      },
      () => {
        finish({ status: "failed" });
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [isEnabled, attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt(attempt + 1);
  };

  return { state, retry };
}
