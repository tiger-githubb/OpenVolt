import { buttonVariants } from "@openvolt/ui/components/button";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";

import { PanelPage } from "./panel-page";
import { texts } from "./texts";

export function NotFoundPage() {
  return (
    <PanelPage>
      <CardHeader>
        <CardTitle>
          <h1>{texts.notFound.title}</h1>
        </CardTitle>
        <CardDescription>{texts.notFound.explanation}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col">
        <a href="/" className={buttonVariants()}>
          {texts.notFound.homeLink}
        </a>
      </CardContent>
    </PanelPage>
  );
}
