import { Card, CardContent, CardFooter } from "@openvolt/ui/components/card";
import { createFileRoute } from "@tanstack/react-router";
import { Zap } from "lucide-react";

import { contourUrls } from "../map/contours";
import { MapLegend } from "../map/map-legend";
import { ZoneMap } from "../map/zone-map";
import { texts } from "../texts";

const REPOSITORY_URL = "https://github.com/tiger-githubb/OpenVolt";

export const Route = createFileRoute("/")({
  // Les contours se chargent en même temps que le JavaScript, pas après lui.
  head: () => ({
    links: contourUrls.map((href) => ({
      rel: "preload",
      as: "fetch",
      crossOrigin: "anonymous",
      href,
    })),
  }),
  component: HomePage,
});

/** Le panneau est en bas sur téléphone, à gauche sur ordinateur. */
function HomePage() {
  return (
    <main className="relative flex h-dvh flex-col overflow-hidden bg-map-land sm:flex-row-reverse">
      <ZoneMap />
      <Card className="relative max-h-[55%] shrink-0 overflow-y-auto rounded-b-none sm:m-4 sm:max-h-[calc(100%-2rem)] sm:w-72 sm:self-start sm:rounded-b-xl lg:w-94">
        <CardContent className="flex flex-col gap-3">
          <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Zap aria-hidden className="size-5 fill-current" />
            {texts.app.name}
          </h1>
          <p className="text-xl font-semibold tracking-tight text-balance">
            {texts.home.question}
          </p>
          <p>{texts.home.progress}</p>
          <MapLegend />
        </CardContent>
        <CardFooter className="text-sm">
          <p>
            {texts.home.independence}{" "}
            <a href={REPOSITORY_URL} className="underline underline-offset-2">
              {texts.home.projectLink}
            </a>
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
