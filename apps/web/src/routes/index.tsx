import { buttonVariants } from "@openvolt/ui/components/button";
import {
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Zap } from "lucide-react";

import { PanelPage } from "../panel-page";
import { texts } from "../texts";

const REPOSITORY_URL = "https://github.com/tiger-githubb/OpenVolt";

export const Route = createFileRoute("/")({ component: HomePage });

function HomePage() {
  return (
    <PanelPage>
      <CardHeader>
        <CardTitle>
          <h1 className="flex items-center gap-2">
            <Zap aria-hidden className="size-5 fill-current" />
            {texts.app.name}
          </h1>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-2xl font-semibold tracking-tight text-balance">
          {texts.home.question}
        </p>
        <CardDescription>{texts.home.purpose}</CardDescription>
        <p>{texts.home.progress}</p>
        <a
          href={REPOSITORY_URL}
          className={buttonVariants({ className: "mt-3" })}
        >
          {texts.home.projectLink}
          <ArrowUpRight aria-hidden data-icon="inline-end" />
        </a>
      </CardContent>
      <CardFooter>
        <p className="text-balance">{texts.home.independence}</p>
      </CardFooter>
    </PanelPage>
  );
}
