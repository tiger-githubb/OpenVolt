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
  /** Au bout de la première ligne. */
  action: ReactNode;
  children: ReactNode;
};

/** Le haut du panneau, puis le contenu de l'onglet choisi. */
export function HomeTabs({ tab, onShow, action, children }: HomeTabsProps) {
  if (!tab) {
    return (
      <>
        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <AppIcon />
            {texts.app.name}
          </h1>
          {action}
        </div>
        {children}
      </>
    );
  }
  return (
    <Tabs value={tab} onValueChange={onShow} className="gap-3">
      <div className="flex items-center gap-2">
        {/* Les onglets prennent la place du nom, réduit à son icône. */}
        <h1>
          <AppIcon />
          <span className="sr-only">{texts.app.name}</span>
        </h1>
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
        {action}
      </div>
      <TabsContent key={tab} value={tab} className="flex flex-col gap-3">
        {children}
      </TabsContent>
    </Tabs>
  );
}

function AppIcon() {
  return <Zap aria-hidden className="size-5 fill-current" />;
}
