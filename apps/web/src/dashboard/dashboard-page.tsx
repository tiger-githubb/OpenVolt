import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, LogOut, RefreshCw } from "lucide-react";

import { LoadingIcon } from "../loading-icon";
import { usePhoneTime } from "../zone-status/phone-time";
import { AccessPanel } from "./access-panel";
import { type DashboardState, useDashboard } from "./dashboard-data";
import { dashboardTexts } from "./dashboard-texts";
import { ReportList } from "./report-list";
import { SuspensionCard } from "./suspension-card";
import { ZoneStateList } from "./zone-state-list";

/** Le HTML de cette page est public : rien n'y figure avant la connexion. */
export function DashboardPage() {
  const { state, ...actions } = useDashboard();

  return state.status === "ready" ? (
    <Dashboard state={state} {...actions} />
  ) : (
    <AccessPanel
      status={state.status}
      onRetry={actions.refresh}
      onSignOut={actions.signOut}
    />
  );
}

type DashboardProps = Omit<ReturnType<typeof useDashboard>, "state"> & {
  state: Extract<DashboardState, { status: "ready" }>;
};

function Dashboard({ state, refresh, signOut, ...actions }: DashboardProps) {
  const { dashboard, activity } = state;
  const isBusy = activity === "busy";
  // L'horloge part avec les données : plus tôt, elle serait en retard sur elles.
  const now = usePhoneTime() + dashboard.clockGapMilliseconds;

  return (
    <main className="min-h-dvh bg-map-land">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold tracking-tight">
            {dashboardTexts.title}
          </h1>
          <div className="flex flex-wrap gap-2">
            {/* Désactivé, un bouton perdrait le focus du clavier. */}
            <Button
              variant="outline"
              aria-disabled={isBusy}
              onClick={isBusy ? undefined : refresh}
            >
              {isBusy ? (
                <LoadingIcon data-icon="inline-start" />
              ) : (
                <RefreshCw aria-hidden data-icon="inline-start" />
              )}
              {dashboardTexts.refresh}
            </Button>
            <Button variant="outline" onClick={signOut}>
              <LogOut aria-hidden data-icon="inline-start" />
              {dashboardTexts.signOut}
            </Button>
          </div>
        </header>
        <SuspensionCard
          areReportsSuspended={dashboard.areReportsSuspended}
          isBusy={isBusy}
          onChange={(areReportsSuspended) => {
            actions.changeSuspension(dashboard, areReportsSuspended);
          }}
        />
        {/* Sur téléphone, les zones sont loin sous les signalements. */}
        <a
          href="#etat-des-zones"
          className="flex min-h-11 items-center self-start underline underline-offset-4 lg:hidden"
        >
          {dashboardTexts.zones.jump}
        </a>
        {activity === "failed" ? (
          // Reste visible : l'action peut venir du bas de la liste.
          <Alert className="sticky top-4 z-10">
            <CircleAlert aria-hidden />
            <AlertTitle>{dashboardTexts.stale.title}</AlertTitle>
            <AlertDescription>{dashboardTexts.stale.advice}</AlertDescription>
          </Alert>
        ) : null}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <ReportList
            reports={dashboard.reports}
            now={now}
            isBusy={isBusy}
            changedReportId={dashboard.changedReportId}
            onChangeVisibility={(change) => {
              actions.changeVisibility(dashboard, change);
            }}
            onShowMore={
              dashboard.nextBefore === null
                ? undefined
                : () => {
                    actions.showMore(dashboard);
                  }
            }
          />
          <ZoneStateList statuses={dashboard.zones} now={now} />
        </div>
      </div>
    </main>
  );
}
