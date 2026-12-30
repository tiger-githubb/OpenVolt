import {
  type DetailedReport,
  detailedReportPageSchema,
  type SuspensionChange,
  type VisibilityChange,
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
  areReportsSuspended: boolean;
  /** À ajouter à l'heure de l'appareil pour avoir celle du serveur. */
  clockGapMilliseconds: number;
  /** Le signalement qu'on vient de masquer ou de rétablir. */
  changedReportId?: number;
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

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(path, {
    ...init,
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

function describeStatuses(statuses: ZoneStatusList) {
  return {
    zones: statuses.zones,
    areReportsSuspended: statuses.areReportsSuspended,
    clockGapMilliseconds: Date.parse(statuses.calculatedAt) - Date.now(),
  };
}

/** Demande un changement. La réponse contient déjà son effet sur les zones. */
async function change(
  path: string,
  content: VisibilityChange | SuspensionChange,
) {
  const response = await request(path, {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(content),
  });
  return describeStatuses(zoneStatusListSchema.parse(await response.json()));
}

async function readDashboard(): Promise<Dashboard> {
  const [page, statuses] = await Promise.all([
    read("/v1/admin/reports", detailedReportPageSchema),
    read("/v1/admin/zones/status", zoneStatusListSchema),
  ]);
  return { ...page, ...describeStatuses(statuses) };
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

  const showNext = (readNext: () => Promise<Dashboard>) => {
    run(async () => ({
      status: "ready",
      dashboard: await readNext(),
      activity: "idle",
    }));
  };

  const load = () => {
    showNext(readDashboard);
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
      showNext(async () => {
        const path = `/v1/admin/reports?before=${nextBefore}`;
        const page = await read(path, detailedReportPageSchema);
        return {
          ...rest,
          reports: [...reports, ...page.reports],
          nextBefore: page.nextBefore,
        };
      });
    },
    changeVisibility: (
      dashboard: Dashboard,
      { id, isHidden }: Pick<DetailedReport, "id" | "isHidden">,
    ) => {
      showBusy();
      showNext(async () => {
        const path = `/v1/admin/reports/${id}/visibility`;
        const statuses = await change(path, { isHidden });
        return {
          ...dashboard,
          ...statuses,
          reports: dashboard.reports.map((report) =>
            report.id === id ? { ...report, isHidden } : report,
          ),
          changedReportId: id,
        };
      });
    },
    changeSuspension: (dashboard: Dashboard, areReportsSuspended: boolean) => {
      showBusy();
      showNext(async () => ({
        ...dashboard,
        ...(await change("/v1/admin/suspension", { areReportsSuspended })),
      }));
    },
    signOut: () => {
      showBusy();
      run(async () => {
        await request("/v1/auth/logout", { method: "POST" });
        return { status: "unauthorized" };
      });
    },
  };
}
