import type { ReportReceipt } from "@openvolt/core/api";
import type { Zone } from "@openvolt/core/zones";
import { Card, CardContent } from "@openvolt/ui/components/card";
import { Search } from "lucide-react";
import { useState } from "react";

import { type HomeTab, HomeTabs } from "./home-tabs";
import { saveHomeZone, useHomeZone } from "./home-zone/home-zone-store";
import { ZoneChooser } from "./home-zone/zone-chooser";
import { ZoneConfirmation } from "./home-zone/zone-confirmation";
import { MapLegend } from "./map/map-legend";
import { ZoneMap } from "./map/zone-map";
import { OutageList } from "./outages/outage-list";
import { HidePanelButton, ShowPanelButton } from "./panel-toggle";
import { ReportPanel } from "./report/report-panel";
import {
  clearSharedLink,
  type SharedLink,
  useSharedLink,
} from "./share/shared-link";
import { UnknownLinkNotice } from "./share/unknown-link-notice";
import { texts } from "./texts";
import { ColorSample } from "./zone-status/color-sample";
import { DataAge } from "./zone-status/data-age";
import { findStatusFill } from "./zone-status/zone-fill";
import { ZoneSheet } from "./zone-status/zone-sheet";
import {
  useZoneStatuses,
  type ZoneStatusesState,
} from "./zone-status/zone-statuses";

type CommonStep =
  | { name: "choose" }
  | { name: "confirm"; zone: Zone }
  /** Chercher une autre zone à consulter, sans changer la sienne. */
  | { name: "explore" }
  /** Les coupures en ce moment. */
  | { name: "outages" }
  /** La fiche d'une autre zone que la sienne. */
  | { name: "visit"; zone: Zone };

type ChosenStep = CommonStep | { name: "home" };
type Step = CommonStep | { name: "home"; zone: Zone };

/** La zone du lien est à confirmer à la première visite, puis à consulter. */
function findLinkedStep(
  homeZone: Zone | null | undefined,
  link: SharedLink,
): ChosenStep {
  if (link.name === "unknown") {
    return { name: "home" };
  }
  return { name: homeZone ? "visit" : "confirm", zone: link.zone };
}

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

/** Caché, le panneau laisse toute la place à la carte. */
type PanelVisibility = "shown" | "hidden" | "reopened";

function findShownZone(step: Step | undefined) {
  return step && "zone" in step ? step.zone : undefined;
}

/** Le panneau est en bas sur téléphone, à gauche sur ordinateur. */
export function HomePage() {
  const homeZone = useHomeZone();
  /** Vide tant que la personne n'a rien fait : la zone retenue décide. */
  const [chosenStep, setChosenStep] = useState<ChosenStep>();
  /** Un lien partagé passe devant, jusqu'au prochain geste. */
  const link = useSharedLink();
  /** Un onglet garde le clavier : on continue avec les flèches. */
  const [takesFocus, setTakesFocus] = useState(false);
  const [panel, setPanel] = useState<PanelVisibility>("shown");
  const isPanelHidden = panel === "hidden";
  const step = findStep(
    homeZone,
    link ? findLinkedStep(homeZone, link) : chosenStep,
  );
  const setStep = (next: ChosenStep) => {
    clearSharedLink();
    setChosenStep(next);
    setTakesFocus(true);
    setPanel("shown");
  };
  const showTab = (tab: HomeTab) => {
    const tabStart: ChosenStep = { name: tab };
    clearSharedLink();
    setChosenStep(tabStart);
    setTakesFocus(false);
  };
  const shownZone = findShownZone(step);
  // Avant le choix de sa zone, l'état des zones n'est ni demandé ni affiché.
  const { state, retry, applyReceipt } = useZoneStatuses({
    isEnabled: Boolean(homeZone),
    watchedIds: [homeZone?.id, shownZone?.id],
  });
  const isDefiningHome = step?.name === "choose" || step?.name === "confirm";

  return (
    // Le panneau vient d'abord : au clavier, on l'atteint avant la carte.
    <main className="relative flex h-dvh flex-col-reverse overflow-hidden bg-map-land sm:flex-row">
      <Card
        hidden={isPanelHidden}
        className="relative z-10 max-h-[70%] shrink-0 overflow-y-auto rounded-b-none max-sm:has-data-searching:h-full max-sm:has-data-searching:max-h-full max-sm:has-data-searching:rounded-none sm:m-4 sm:max-h-[calc(100%-2rem)] sm:w-72 sm:self-start sm:rounded-b-xl lg:w-94"
      >
        <CardContent className="flex flex-col gap-3">
          <HomeTabs
            tab={homeZone && step ? findTab(step) : undefined}
            onShow={showTab}
            action={
              <HidePanelButton
                takesFocus={panel === "reopened"}
                onHide={() => {
                  setPanel("hidden");
                }}
              />
            }
          >
            {step && link?.name === "unknown" ? (
              <UnknownLinkNotice hasHomeZone={Boolean(homeZone)} />
            ) : null}
            <DataAge state={state} />
            <CurrentStep
              step={step}
              homeZone={homeZone}
              state={state}
              onRetry={retry}
              onReceipt={applyReceipt}
              takesFocus={link ? link.name === "zone" : takesFocus}
              onStep={setStep}
            />
          </HomeTabs>
          <div className="max-sm:group-has-data-searching/card:hidden">
            <MapLegend />
          </div>
        </CardContent>
      </Card>
      {isPanelHidden ? (
        <HiddenPanel
          step={step}
          state={state}
          onShow={() => {
            setPanel("reopened");
          }}
        />
      ) : null}
      <ZoneMap
        statuses={state.status === "ready" ? state.statuses.byId : undefined}
        homeZone={homeZone}
        shownZone={shownZone}
        areControlsHidden={isPanelHidden}
        onPick={(zone) => {
          setStep({ name: isDefiningHome ? "confirm" : "visit", zone });
        }}
      />
    </main>
  );
}

type HiddenPanelProps = {
  step: Step | undefined;
  state: ZoneStatusesState;
  onShow: () => void;
};

/** Le panneau réduit à un bouton : la zone et sa couleur, ou l'étape en cours. */
function HiddenPanel({ step, state, onShow }: HiddenPanelProps) {
  const zone = findShownZone(step);
  if (!zone) {
    return (
      <ShowPanelButton
        content={
          step?.name === "outages"
            ? texts.tabs.outages
            : texts.homeZone.searchLabel
        }
        icon={<Search aria-hidden />}
        onShow={onShow}
      />
    );
  }
  const status =
    state.status === "ready" ? state.statuses.byId.get(zone.id) : undefined;
  return (
    <ShowPanelButton
      content={zone.name}
      icon={status ? <ColorSample fills={[findStatusFill(status)]} /> : null}
      onShow={onShow}
    />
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

  const showOutages = () => {
    onStep({ name: "outages" });
  };

  switch (step?.name) {
    case undefined:
      return <p className="text-balance">{texts.home.question}</p>;
    case "choose":
      return (
        <ZoneChooser
          purpose="home"
          takesFocus={takesFocus}
          onChoose={(zone) => {
            onStep({ name: "confirm", zone });
          }}
          onBack={homeZone ? showHome : undefined}
        />
      );
    case "explore":
      return (
        <ZoneChooser
          purpose="visit"
          takesFocus={takesFocus}
          onChoose={(zone) => {
            onStep({ name: "visit", zone });
          }}
          onBack={showOutages}
        />
      );
    case "outages":
      return (
        <OutageList
          state={state}
          takesFocus={takesFocus}
          onRetry={props.onRetry}
          onOpen={(zone) => {
            onStep({ name: "visit", zone });
          }}
          onSearch={() => {
            onStep({ name: "explore" });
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
      return (
        <ZoneStep
          {...props}
          step={step}
          onBack={showOutages}
          onChange={choose}
        />
      );
  }
}

type ZoneStepProps = Omit<CurrentStepProps, "step"> & {
  step: Extract<Step, { name: "home" | "visit" }>;
  onBack: () => void;
  onChange: () => void;
};

function ZoneStep(props: ZoneStepProps) {
  const { step, state, takesFocus, onRetry, onReceipt } = props;
  const { zone } = step;
  const isHome = step.name === "home";
  return (
    <ZoneSheet
      key={zone.id}
      zone={zone}
      state={state}
      takesFocus={takesFocus}
      onRetry={onRetry}
      onBack={isHome ? undefined : props.onBack}
      onChange={isHome ? props.onChange : undefined}
    >
      <ReportPanel
        zone={zone}
        isHome={isHome}
        state={state}
        onReceipt={onReceipt}
      />
    </ZoneSheet>
  );
}
