import type { ReportReceipt } from "@openvolt/core/api";
import type { Zone } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { Card, CardContent, CardFooter } from "@openvolt/ui/components/card";
import { Zap } from "lucide-react";
import { useState } from "react";

import { saveHomeZone, useHomeZone } from "./home-zone/home-zone-store";
import { ZoneChooser } from "./home-zone/zone-chooser";
import { ZoneConfirmation } from "./home-zone/zone-confirmation";
import { MapLegend } from "./map/map-legend";
import { ZoneMap } from "./map/zone-map";
import { ReportPanel } from "./report/report-panel";
import { texts } from "./texts";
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
  /** La fiche d'une autre zone que la sienne. */
  | { name: "visit"; zone: Zone };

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

/** Le panneau est en bas sur téléphone, à gauche sur ordinateur. */
export function HomePage() {
  const homeZone = useHomeZone();
  /** Vide tant que la personne n'a rien fait : la zone retenue décide. */
  const [chosenStep, setStep] = useState<ChosenStep>();
  const step = findStep(homeZone, chosenStep);
  // Avant le choix de sa zone, l'état des zones n'est ni demandé ni affiché.
  const { state, retry, applyReceipt } = useZoneStatuses({
    isEnabled: Boolean(homeZone),
  });
  const isDefiningHome = step?.name === "choose" || step?.name === "confirm";

  return (
    // Le panneau vient d'abord : au clavier, on l'atteint avant la carte.
    <main className="relative flex h-dvh flex-col-reverse overflow-hidden bg-map-land sm:flex-row">
      <Card className="relative z-10 max-h-[70%] shrink-0 overflow-y-auto rounded-b-none max-sm:has-data-searching:h-full max-sm:has-data-searching:max-h-full max-sm:has-data-searching:rounded-none sm:m-4 sm:max-h-[calc(100%-2rem)] sm:w-72 sm:self-start sm:rounded-b-xl lg:w-94">
        <CardContent className="flex flex-col gap-3">
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Zap aria-hidden className="size-5 fill-current" />
            {texts.app.name}
          </h1>
          <CurrentStep
            step={step}
            homeZone={homeZone}
            state={state}
            onRetry={retry}
            onReceipt={applyReceipt}
            takesFocus={chosenStep !== undefined}
            onStep={setStep}
          />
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
        shownZone={step && "zone" in step ? step.zone : undefined}
        onPick={(zone) => {
          setStep(
            isDefiningHome
              ? { name: "confirm", zone }
              : { name: "visit", zone },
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
  onReceipt: (receipt: ReportReceipt) => void;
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
    case "visit": {
      const isHome = step.name === "home";
      return (
        <>
          <ZoneSheet
            key={step.zone.id}
            zone={step.zone}
            isHome={isHome}
            state={state}
            takesFocus={takesFocus}
            onRetry={props.onRetry}
          >
            <ReportPanel
              zone={step.zone}
              isHome={isHome}
              state={state}
              onReceipt={props.onReceipt}
            />
            <Button
              variant="outline"
              onClick={() => {
                onStep({ name: "explore" });
              }}
            >
              {texts.zoneStatus.visitAnother}
            </Button>
            <Button variant="outline" onClick={isHome ? choose : showHome}>
              {isHome ? texts.homeZone.change : texts.zoneStatus.backHome}
            </Button>
          </ZoneSheet>
          <MapLegend />
        </>
      );
    }
  }
}
