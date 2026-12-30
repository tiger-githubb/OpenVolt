import stylesUrl from "@openvolt/ui/styles.css?url";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useMatch,
} from "@tanstack/react-router";

import { IS_TEST_VERSION, TestVersionBadge } from "../test-version";
import { texts } from "../texts";
import { ThemeScript } from "../theme";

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
      ...(IS_TEST_VERSION ? [{ name: "robots", content: "noindex" }] : []),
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
    // Le thème choisi ajoute une classe avant que React reprenne la page.
    <html lang="fr" suppressHydrationWarning>
      <head>
        <HeadContent />
        <ThemeScript />
      </head>
      <body>
        <Outlet />
        <TestVersionBadge />
        {isNotFoundFile ? null : <Scripts />}
      </body>
    </html>
  );
}
