import {
  type ReportReceipt,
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
  areReportsSuspended: boolean;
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

function findClockGap(calculatedAt: string) {
  return Date.parse(calculatedAt) - Date.now();
}

/** Rien n'est demandé tant que `isEnabled` est faux. */
export function useZoneStatuses({ isEnabled }: { isEnabled: boolean }) {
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
      ({ calculatedAt, areReportsSuspended, zones }) => {
        const statuses = {
          byId: new Map(zones.map((zone) => [zone.id, zone])),
          clockGapMilliseconds: findClockGap(calculatedAt),
          areReportsSuspended,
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

  /** Affiche aussitôt l'état d'une zone après une réponse. */
  const applyReceipt = ({ calculatedAt, zone }: ReportReceipt) => {
    setState((current) =>
      current.status === "ready"
        ? {
            status: "ready",
            statuses: {
              ...current.statuses,
              byId: new Map(current.statuses.byId).set(zone.id, zone),
              clockGapMilliseconds: findClockGap(calculatedAt),
            },
          }
        : current,
    );
  };

  return { state, retry, applyReceipt };
}
