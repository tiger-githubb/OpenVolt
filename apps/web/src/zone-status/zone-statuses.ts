import { ageZoneStatus } from "@openvolt/core/aging";
import {
  type ReportReceipt,
  type ZoneStatus,
  type ZoneStatusList,
  zoneStatusListSchema,
} from "@openvolt/core/api";
import { findLeadingAnswer } from "@openvolt/core/confidence";
import { useEffect, useMemo, useState } from "react";

import { readLatestReceipts, saveLatestReceipt } from "./latest-receipts";
import { usePhoneTime } from "./phone-time";
import { createRefresher } from "./refresher";

const LOADING_TIMEOUT_MILLISECONDS = 20_000;
const OUTAGE_PERIOD_MILLISECONDS = 60_000;
const CALM_PERIOD_MILLISECONDS = 3 * 60_000;

export type ZoneStatuses = {
  /** Une zone absente n'est pas encore ouverte. */
  byId: ReadonlyMap<string, ZoneStatus>;
  /** L'heure du serveur, seule référence : celle du téléphone est souvent fausse. */
  now: number;
  calculatedAt: string;
  hasRefreshFailed: boolean;
  areReportsSuspended: boolean;
};

export type ZoneStatusesState =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; statuses: ZoneStatuses };

type Received = {
  list: ZoneStatusList;
  receipts: ReportReceipt[];
  /** À ajouter à l'heure du téléphone pour avoir celle du serveur. */
  clockGapMilliseconds: number;
  /** À l'heure du téléphone. */
  checkedAt: number;
  hasRefreshFailed: boolean;
};

type Loading =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; received: Received };

async function fetchZoneStatuses(): Promise<ZoneStatusList> {
  const response = await fetch("/v1/zones/status", {
    signal: AbortSignal.timeout(LOADING_TIMEOUT_MILLISECONDS),
  });
  if (!response.ok) {
    throw new Error(`État des zones indisponible (${response.status})`);
  }
  return zoneStatusListSchema.parse(await response.json());
}

/** Chaque centre Cloudflare a son cache : une liste reçue après peut être plus ancienne. */
function keepLatestList(list: ZoneStatusList, known: ZoneStatusList) {
  return Date.parse(list.calculatedAt) < Date.parse(known.calculatedAt)
    ? known
    : list;
}

function acceptList(
  current: Loading,
  list: ZoneStatusList,
  requestedAt: number,
): Loading {
  return {
    status: "ready",
    received: {
      list:
        current.status === "ready"
          ? keepLatestList(list, current.received.list)
          : list,
      receipts: readLatestReceipts(),
      clockGapMilliseconds: Date.parse(list.sentAt) - requestedAt,
      checkedAt: Date.now(),
      hasRefreshFailed: false,
    },
  };
}

/** Les derniers états reçus restent affichés, avec leur ancienneté. */
function markFailure(current: Loading): Loading {
  if (current.status !== "ready") {
    return { status: "failed" };
  }
  const { received } = current;
  return {
    status: "ready",
    received: { ...received, checkedAt: Date.now(), hasRefreshFailed: true },
  };
}

/** Pour chaque zone, garde l'état calculé en dernier, tel qu'il vaut maintenant. */
function describeZones({ list, receipts }: Received, now: Date) {
  const latest = new Map(list.zones.map((zone) => [zone.id, zone]));
  for (const { calculatedAt, zone } of receipts) {
    if (Date.parse(calculatedAt) >= Date.parse(list.calculatedAt)) {
      latest.set(zone.id, zone);
    }
  }
  return new Map(
    [...latest].map(([id, zone]) => [id, ageZoneStatus(zone, now)]),
  );
}

function describeState(loading: Loading, phoneTime: number): ZoneStatusesState {
  if (loading.status !== "ready") {
    return loading;
  }
  const { list, clockGapMilliseconds, checkedAt, hasRefreshFailed } =
    loading.received;
  // `phoneTime` avance par paliers : il peut dater d'avant la mise à jour.
  const now = Math.max(phoneTime, checkedAt) + clockGapMilliseconds;
  return {
    status: "ready",
    statuses: {
      byId: describeZones(loading.received, new Date(now)),
      now,
      calculatedAt: list.calculatedAt,
      hasRefreshFailed,
      areReportsSuspended: list.areReportsSuspended,
    },
  };
}

function isInOutage(state: ZoneStatusesState, zoneId: string | undefined) {
  const status =
    state.status === "ready" && zoneId
      ? state.statuses.byId.get(zoneId)
      : undefined;
  return status ? findLeadingAnswer(status.state) === "outage" : false;
}

type ZoneStatusesOptions = {
  /** Rien n'est demandé tant que c'est faux. */
  isEnabled: boolean;
  /** Ma zone et la zone ouverte : une coupure y accélère les mises à jour. */
  watchedIds: (string | undefined)[];
};

/** L'état des zones, mis à jour tant que la page est visible. */
export function useZoneStatuses(options: ZoneStatusesOptions) {
  const { isEnabled, watchedIds } = options;
  const [loading, setLoading] = useState<Loading>({ status: "loading" });
  const phoneTime = usePhoneTime();
  const state = useMemo(
    () => describeState(loading, phoneTime),
    [loading, phoneTime],
  );

  const [refresher] = useState(() =>
    createRefresher(async () => {
      // Avant l'envoi : une ancienneté peut être surestimée du temps du
      // trajet, jamais sous-estimée.
      const requestedAt = Date.now();
      try {
        const list = await fetchZoneStatuses();
        setLoading((current) => acceptList(current, list, requestedAt));
      } catch (error) {
        setLoading(markFailure);
        throw error;
      }
    }, CALM_PERIOD_MILLISECONDS),
  );

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    refresher.start();
    return refresher.stop;
  }, [isEnabled, refresher]);

  const period = watchedIds.some((id) => isInOutage(state, id))
    ? OUTAGE_PERIOD_MILLISECONDS
    : CALM_PERIOD_MILLISECONDS;
  useEffect(() => {
    refresher.setPeriod(period);
  }, [period, refresher]);

  const retry = () => {
    setLoading({ status: "loading" });
    void refresher.refresh();
  };

  /** Affiche aussitôt l'état d'une zone après une réponse. */
  const applyReceipt = (receipt: ReportReceipt) => {
    saveLatestReceipt(receipt);
    setLoading((current) =>
      current.status === "ready"
        ? {
            ...current,
            received: { ...current.received, receipts: readLatestReceipts() },
          }
        : current,
    );
  };

  return { state, retry, applyReceipt };
}
