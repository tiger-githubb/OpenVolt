import { SIGN_IN_PROBLEMS } from "@openvolt/core/admin";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@openvolt/ui/components/alert";
import { Button, buttonVariants } from "@openvolt/ui/components/button";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";
import { CircleAlert } from "lucide-react";

import { LoadingIcon } from "../loading-icon";
import { PanelPage } from "../panel-page";
import type { DashboardState } from "./dashboard-data";
import { dashboardTexts } from "./dashboard-texts";

type AccessPanelProps = {
  status: Exclude<DashboardState["status"], "ready">;
  onRetry: () => void;
  onSignOut: () => void;
};

/** Ce qui remplace le tableau de bord tant qu'il n'est pas affiché. */
export function AccessPanel(props: AccessPanelProps) {
  return (
    <PanelPage>
      <CardHeader>
        <CardTitle>
          <h1>{dashboardTexts.title}</h1>
        </CardTitle>
        <CardDescription>
          {dashboardTexts.signedOut.explanation}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <AccessDetails {...props} />
      </CardContent>
    </PanelPage>
  );
}

function AccessDetails({ status, onRetry, onSignOut }: AccessPanelProps) {
  switch (status) {
    case "loading":
      return (
        <p role="status" className="flex items-center gap-2">
          <LoadingIcon />
          {dashboardTexts.loading}
        </p>
      );
    case "failed":
      return (
        <>
          <Problem {...dashboardTexts.failed} />
          <Button onClick={onRetry}>{dashboardTexts.retry}</Button>
        </>
      );
    case "forbidden":
      return (
        <>
          <Problem {...dashboardTexts.problems.refused} />
          <Button onClick={onSignOut}>{dashboardTexts.signOut}</Button>
        </>
      );
    case "unauthorized":
      return <SignIn />;
  }
}

/** Affiché seulement après la réponse de l'API : l'adresse est donc connue. */
function SignIn() {
  const reason = window.location.hash.slice(1);
  const problem = SIGN_IN_PROBLEMS.find((known) => known === reason);
  return (
    <>
      {problem ? <Problem {...dashboardTexts.problems[problem]} /> : null}
      <a href="/v1/auth/github" className={buttonVariants()}>
        {dashboardTexts.signedOut.signIn}
      </a>
    </>
  );
}

function Problem({ title, advice }: { title: string; advice: string }) {
  return (
    <Alert>
      <CircleAlert aria-hidden />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{advice}</AlertDescription>
    </Alert>
  );
}
