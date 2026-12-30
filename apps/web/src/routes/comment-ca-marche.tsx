import { createFileRoute } from "@tanstack/react-router";

import { HowItWorksPage } from "../how-it-works/how-it-works-page";

// Le titre est écrit ici : importer les textes de cette page les chargerait
// aussi avec la carte.
export const Route = createFileRoute("/comment-ca-marche")({
  head: () => ({
    meta: [
      { title: "Comment ça marche - Ezo" },
      {
        name: "description",
        content:
          "Comment Ezo décide de l’état d’une zone, ce qui est gardé et qui construit la carte.",
      },
    ],
  }),
  component: HowItWorksPage,
});
