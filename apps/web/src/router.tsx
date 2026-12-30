import { createRouter } from "@tanstack/react-router";

import { NotFoundPage } from "./not-found-page";
import { routeTree } from "./route-tree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    defaultNotFoundComponent: NotFoundPage,
  });
}
