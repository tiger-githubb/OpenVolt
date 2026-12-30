import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@openvolt/ui/components/alert-dialog";
import { Button } from "@openvolt/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";
import { CircleCheck, CirclePause } from "lucide-react";
import { useState } from "react";

import { dashboardTexts } from "./dashboard-texts";

type SuspensionCardProps = {
  areReportsSuspended: boolean;
  isBusy: boolean;
  onChange: (areReportsSuspended: boolean) => void;
};

/** L'état actuel, puis l'action inverse. Seule la suspension se confirme. */
export function SuspensionCard(props: SuspensionCardProps) {
  const { areReportsSuspended, isBusy, onChange } = props;
  const [isConfirming, setIsConfirming] = useState(false);
  const { confirmation, ...texts } = dashboardTexts.suspension;
  const current = areReportsSuspended ? texts.suspended : texts.open;
  const Icon = areReportsSuspended ? CirclePause : CircleCheck;

  const handlePress = () => {
    if (!areReportsSuspended) {
      setIsConfirming(true);
    } else if (!isBusy) {
      onChange(false);
    }
  };

  return (
    <Card>
      <CardHeader role="status">
        <CardTitle>
          <h2 className="flex items-center gap-2">
            <Icon aria-hidden className="size-5 shrink-0" />
            {current.title}
          </h2>
        </CardTitle>
        <CardDescription>{current.explanation}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Le même bouton dans les deux états : il garde le focus. */}
        <Button
          variant={areReportsSuspended ? "default" : "outline"}
          className="w-full whitespace-normal sm:w-auto"
          aria-haspopup={areReportsSuspended ? undefined : "dialog"}
          aria-disabled={areReportsSuspended && isBusy}
          onClick={handlePress}
        >
          {current.action}
        </Button>
      </CardContent>
      <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmation.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation.explanation}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{confirmation.cancel}</AlertDialogCancel>
            <AlertDialogAction
              aria-disabled={isBusy}
              onClick={() => {
                if (!isBusy) {
                  setIsConfirming(false);
                  onChange(true);
                }
              }}
            >
              {confirmation.confirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
