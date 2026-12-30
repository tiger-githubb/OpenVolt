import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@openvolt/ui/components/tabs";
import { Zap } from "lucide-react";
import type { ReactNode } from "react";

import { texts } from "./texts";

const HOME_TABS = ["home", "outages"] as const;
export type HomeTab = (typeof HOME_TABS)[number];

type HomeTabsProps = {
  /** Vide tant que la zone n'est pas définie : il n'y a alors rien d'autre à voir. */
  tab: HomeTab | undefined;
  onShow: (tab: HomeTab) => void;
  children: ReactNode;
};

/** Le haut du panneau, puis le contenu de l'onglet choisi. */
export function HomeTabs({ tab, onShow, children }: HomeTabsProps) {
  if (!tab) {
    return (
      <>
        <AppName />
        {children}
      </>
    );
  }
  return (
    <Tabs value={tab} onValueChange={onShow} className="gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <AppName />
        <TabsList
          activateOnFocus
          aria-label={texts.tabs.name}
          className="flex-1"
        >
          {HOME_TABS.map((name) => (
            <TabsTrigger
              key={name}
              value={name}
              // L'onglet déjà choisi ramène à son contenu depuis une fiche.
              onClick={() => {
                onShow(name);
              }}
            >
              {texts.tabs[name]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent key={tab} value={tab} className="flex flex-col gap-3">
        {children}
      </TabsContent>
    </Tabs>
  );
}

function AppName() {
  return (
    <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
      <Zap aria-hidden className="size-5 fill-current" />
      {texts.app.name}
    </h1>
  );
}
