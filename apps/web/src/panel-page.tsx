import { Card } from "@openvolt/ui/components/card";
import type { ReactNode } from "react";

/** Un panneau détaché du fond : en bas sur téléphone, au centre sur ordinateur. */
export function PanelPage({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-end bg-map-land p-4 sm:justify-center">
      <Card className="w-full max-w-md">{children}</Card>
    </main>
  );
}
