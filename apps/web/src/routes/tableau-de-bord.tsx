import { createFileRoute } from "@tanstack/react-router";

import { DashboardPage } from "../dashboard/dashboard-page";

// Cette page n'est liée depuis aucune autre. Le titre est écrit ici : importer
// les textes du tableau de bord les chargerait aussi chez les habitants.
export const Route = createFileRoute("/tableau-de-bord")({
  head: () => ({
    meta: [
      { title: "Tableau de bord d’Ezo" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardPage,
});
