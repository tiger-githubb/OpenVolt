import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "../home-page";
import { contourUrls } from "../map/contours";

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
