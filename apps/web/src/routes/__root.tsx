import stylesUrl from "@openvolt/ui/styles.css?url";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useMatch,
} from "@tanstack/react-router";

import { texts } from "../texts";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { title: texts.app.title },
      { name: "description", content: texts.app.description },
    ],
    links: [
      { rel: "stylesheet", href: stylesUrl },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  // 404.html est servi à une autre adresse que la sienne : React ne pourrait
  // pas reprendre la page. Elle n'a qu'un lien et se passe de JavaScript.
  const isNotFoundFile =
    useMatch({ from: "/404", shouldThrow: false }) !== undefined;

  return (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        {isNotFoundFile ? null : <Scripts />}
      </body>
    </html>
  );
}
