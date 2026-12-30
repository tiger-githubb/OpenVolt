import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { Card, CardContent, CardFooter } from "@openvolt/ui/components/card";
import { useState } from "react";

import { type HomeTab, HomeTabs } from "./home-tabs";
import { saveHomeZone, useHomeZone } from "./home-zone/home-zone-store";
import { ZoneChooser } from "./home-zone/zone-chooser";
import { ZoneConfirmation } from "./home-zone/zone-confirmation";
import { MapLegend } from "./map/map-legend";
import { ZoneMap } from "./map/zone-map";
import { OutageList } from "./outages/outage-list";
import { OtherZonesNews } from "./report/report-news";
import { type ReportOutbox, useReportOutbox } from "./report/report-outbox";
import { ReportPanel } from "./report/report-panel";
import { texts } from "./texts";
import { DataAge } from "./zone-status/data-age";
import { ZoneSheet } from "./zone-status/zone-sheet";
import {
  useZoneStatuses,
  type ZoneStatusesState,
} from "./zone-status/zone-statuses";

const REPOSITORY_URL = "https://github.com/tiger-githubb/OpenVolt";

type CommonStep =
  | { name: "choose" }
  | { name: "confirm"; zone: Zone }
  /** Chercher une autre zone à consulter, sans changer la sienne. */
  | { name: "explore" }
  /** Les coupures en ce moment. */
  | { name: "outages" }
  /** La fiche d'une autre zone que la sienne. */
  | { name: "visit"; zone: Zone; isFromOutages?: boolean };

type ChosenStep = CommonStep | { name: "home" };
type Step = CommonStep | { name: "home"; zone: Zone };

/** L'étape affichée. Sans zone définie, on ne peut que choisir ou confirmer. */
function findStep(
  homeZone: Zone | null | undefined,
  chosen: ChosenStep | undefined,
): Step | undefined {
  if (homeZone === undefined) {
    return undefined;
  }
  if (chosen?.name === "confirm") {
    return chosen;
  }
  if (!homeZone) {
    return { name: "choose" };
  }
  if (
    !chosen ||
    chosen.name === "home" ||
    (chosen.name === "visit" && chosen.zone === homeZone)
  ) {
    return { name: "home", zone: homeZone };
  }
  return chosen;
}

/** « Ma zone » ne montre que la sienne : une autre zone va dans « En ce moment ». */
function findTab({ name }: Step): HomeTab {
  switch (name) {
    case "home":
    case "choose":
    case "confirm":
      return "home";
    case "outages":
    case "explore":
    case "visit":
      return "outages";
  }
}

/** La liste reste le point de retour des zones ouvertes depuis elle. */
function leadsBackToOutages(step: Step | undefined) {
  return (
    step?.name === "outages" ||
    (step?.name === "visit" && step.isFromOutages === true)
  );
}

function findShownZone(step: Step | undefined) {
  return step && "zone" in step ? step.zone : undefined;
}

/** La zone dont la fiche est ouverte, avec ses réponses. */
function findSheetZoneId(step: Step | undefined) {
  return step?.name === "home" || step?.name === "visit"
    ? step.zone.id
    : undefined;
}

/** Le panneau est en bas sur téléphone, à gauche sur ordinateur. */
export function HomePage() {
  const homeZone = useHomeZone();
  /** Vide tant que la personne n'a rien fait : la zone retenue décide. */
  const [chosenStep, setChosenStep] = useState<ChosenStep>();
  /** Un onglet garde le clavier : on continue avec les flèches. */
  const [takesFocus, setTakesFocus] = useState(false);
  const step = findStep(homeZone, chosenStep);
  const setStep = (next: ChosenStep) => {
    setChosenStep(next);
    setTakesFocus(true);
  };
  const showTab = (tab: HomeTab) => {
    const tabStart: ChosenStep = { name: tab };
    setChosenStep(tabStart);
    setTakesFocus(false);
  };
  const shownZone = findShownZone(step);
  // Avant le choix de sa zone, l'état des zones n'est ni demandé ni affiché.
  const { state, retry, applyReceipt } = useZoneStatuses({
    isEnabled: Boolean(homeZone),
    watchedIds: [homeZone?.id, shownZone?.id],
  });
  const outbox = useReportOutbox(applyReceipt);
  const isDefiningHome = step?.name === "choose" || step?.name === "confirm";

  return (
    // Le panneau vient d'abord : au clavier, on l'atteint avant la carte.
    <main className="relative flex h-dvh flex-col-reverse overflow-hidden bg-map-land sm:flex-row">
      <Card className="relative z-10 max-h-[70%] shrink-0 overflow-y-auto rounded-b-none max-sm:has-data-searching:h-full max-sm:has-data-searching:max-h-full max-sm:has-data-searching:rounded-none sm:m-4 sm:max-h-[calc(100%-2rem)] sm:w-72 sm:self-start sm:rounded-b-xl lg:w-94">
        <CardContent className="flex flex-col gap-3">
          <HomeTabs
            tab={homeZone && step ? findTab(step) : undefined}
            onShow={showTab}
          >
            <DataAge state={state} />
            <OtherZonesNews
              outbox={outbox}
              shownZoneId={findSheetZoneId(step)}
            />
            <CurrentStep
              step={step}
              homeZone={homeZone}
              state={state}
              onRetry={retry}
              outbox={outbox}
              takesFocus={takesFocus}
              onStep={setStep}
            />
          </HomeTabs>
        </CardContent>
        <CardFooter className="text-sm max-sm:group-has-data-searching/card:hidden">
          <p>
            {texts.home.independence}{" "}
            <a href={REPOSITORY_URL} className="underline underline-offset-2">
              {texts.home.projectLink}
            </a>
          </p>
        </CardFooter>
      </Card>
      <ZoneMap
        statuses={state.status === "ready" ? state.statuses.byId : undefined}
        homeZone={homeZone}
        shownZone={shownZone}
        onPick={(zone) => {
          setStep(
            isDefiningHome
              ? { name: "confirm", zone }
              : {
                  name: "visit",
                  zone,
                  isFromOutages: leadsBackToOutages(step),
                },
          );
        }}
      />
    </main>
  );
}

type CurrentStepProps = {
  step: Step | undefined;
  homeZone: Zone | null | undefined;
  state: ZoneStatusesState;
  onRetry: () => void;
  outbox: ReportOutbox;
  takesFocus: boolean;
  onStep: (step: ChosenStep) => void;
};

function CurrentStep(props: CurrentStepProps) {
  const { step, homeZone, state, takesFocus, onStep } = props;
  const choose = () => {
    onStep({ name: "choose" });
  };
  const showHome = () => {
    onStep({ name: "home" });
  };

  switch (step?.name) {
    case undefined:
      return <p className="text-balance">{texts.home.question}</p>;
    case "choose":
      return (
        <ZoneChooser
          purpose="home"
          homeZone={homeZone}
          takesFocus={takesFocus}
          onChoose={(zone) => {
            onStep({ name: "confirm", zone });
          }}
          onBackHome={showHome}
        />
      );
    case "explore":
      return (
        <ZoneChooser
          purpose="visit"
          homeZone={homeZone}
          takesFocus={takesFocus}
          onChoose={(zone) => {
            onStep({ name: "visit", zone });
          }}
          onBackHome={showHome}
        />
      );
    case "outages":
      return (
        <OutageList
          state={state}
          takesFocus={takesFocus}
          onRetry={props.onRetry}
          onOpen={(zone) => {
            onStep({ name: "visit", zone, isFromOutages: true });
          }}
        />
      );
    case "confirm":
      return (
        <ZoneConfirmation
          key={step.zone.id}
          zone={step.zone}
          onConfirm={() => {
            saveHomeZone(step.zone);
            showHome();
          }}
          onChooseAnother={choose}
        />
      );
    case "home":
    case "visit":
      return <ZoneStep {...props} step={step} />;
  }
}

type ZoneStepProps = Omit<CurrentStepProps, "step" | "homeZone"> & {
  step: Extract<Step, { name: "home" | "visit" }>;
};

function ZoneStep(props: ZoneStepProps) {
  const { step, state, takesFocus, onRetry, outbox, onStep } = props;
  const { zone } = step;
  const isHome = step.name === "home";
  const lastAction = findLastAction(step);
  return (
    <>
      <ZoneSheet
        key={zone.id}
        zone={zone}
        isHome={isHome}
        state={state}
        takesFocus={takesFocus}
        onRetry={onRetry}
      >
        <ReportPanel
          zone={zone}
          isHome={isHome}
          state={state}
          outbox={outbox}
        />
        <Button
          variant="outline"
          onClick={() => {
            onStep({ name: "explore" });
          }}
        >
          {texts.zoneStatus.visitAnother}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            onStep(lastAction.step);
          }}
        >
          {lastAction.label}
        </Button>
      </ZoneSheet>
      <MapLegend />
    </>
  );
}

/** Le dernier bouton de la fiche : changer sa zone, ou revenir d'où l'on vient. */
function findLastAction(step: ZoneStepProps["step"]): {
  label: string;
  step: ChosenStep;
} {
  if (step.name === "home") {
    return { label: texts.homeZone.change, step: { name: "choose" } };
  }
  return leadsBackToOutages(step)
    ? { label: texts.outages.backToList, step: { name: "outages" } }
    : { label: texts.zoneStatus.backHome, step: { name: "home" } };
}
