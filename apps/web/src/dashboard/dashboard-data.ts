import {
  type DetailedReport,
  detailedReportPageSchema,
} from "@openvolt/core/admin";
import { type ZoneStatusList, zoneStatusListSchema } from "@openvolt/core/api";
import { useEffect, useState } from "react";
import type * as z from "zod/mini";

const LOADING_TIMEOUT_MILLISECONDS = 20_000;

type Dashboard = {
  reports: DetailedReport[];
  /** Où commence la suite des signalements, ou `null` à la fin. */
  nextBefore: number | null;
  zones: ZoneStatusList["zones"];
  /** À ajouter à l'heure de l'appareil pour avoir celle du serveur. */
  clockGapMilliseconds: number;
};

export type DashboardState =
  | { status: "loading" | "failed" | "unauthorized" | "forbidden" }
  | {
      status: "ready";
      dashboard: Dashboard;
      activity: "idle" | "busy" | "failed";
    };

class AccessRefusal extends Error {
  readonly reason: "unauthorized" | "forbidden";

  constructor(reason: "unauthorized" | "forbidden") {
    super(reason);
    this.reason = reason;
  }
}

async function request(path: string, method: "GET" | "POST" = "GET") {
  const response = await fetch(path, {
    method,
    signal: AbortSignal.timeout(LOADING_TIMEOUT_MILLISECONDS),
  });
  if (response.status === 401) {
    throw new AccessRefusal("unauthorized");
  }
  if (response.status === 403) {
    throw new AccessRefusal("forbidden");
  }
  if (!response.ok) {
    throw new Error(`Tableau de bord indisponible (${response.status})`);
  }
  return response;
}

async function read<Content>(path: string, schema: z.ZodMiniType<Content>) {
  const response = await request(path);
  return schema.parse(await response.json());
}

async function readDashboard(): Promise<Dashboard> {
  const [page, statuses] = await Promise.all([
    read("/v1/admin/reports", detailedReportPageSchema),
    read("/v1/admin/zones/status", zoneStatusListSchema),
  ]);
  return {
    ...page,
    zones: statuses.zones,
    clockGapMilliseconds: Date.parse(statuses.calculatedAt) - Date.now(),
  };
}

/** Une session refusée retire aussitôt les données de l'écran. */
function describeFailure(
  error: unknown,
  current: DashboardState,
): DashboardState {
  if (error instanceof AccessRefusal) {
    return { status: error.reason };
  }
  return current.status === "ready"
    ? { ...current, activity: "failed" }
    : { status: "failed" };
}

export function useDashboard() {
  const [state, setState] = useState<DashboardState>({ status: "loading" });

  /** Garde l'écran actuel jusqu'à la réponse. */
  const run = (action: () => Promise<DashboardState>) => {
    action().then(setState, (error: unknown) => {
      setState((current) => describeFailure(error, current));
    });
  };

  const load = () => {
    run(async () => ({
      status: "ready",
      dashboard: await readDashboard(),
      activity: "idle",
    }));
  };

  // Le premier chargement seulement : les suivants viennent d'un geste.
  useEffect(load, []);

  const showBusy = () => {
    setState((current) =>
      current.status === "ready"
        ? { ...current, activity: "busy" }
        : { status: "loading" },
    );
  };

  return {
    state,
    refresh: () => {
      showBusy();
      load();
    },
    showMore: ({ reports, nextBefore, ...rest }: Dashboard) => {
      showBusy();
      run(async () => {
        const path = `/v1/admin/reports?before=${nextBefore}`;
        const page = await read(path, detailedReportPageSchema);
        return {
          status: "ready",
          dashboard: {
            ...rest,
            reports: [...reports, ...page.reports],
            nextBefore: page.nextBefore,
          },
          activity: "idle",
        };
      });
    },
    signOut: () => {
      showBusy();
      run(async () => {
        await request("/v1/auth/logout", "POST");
        return { status: "unauthorized" };
      });
    },
  };
}
