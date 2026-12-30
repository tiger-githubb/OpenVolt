import { Button } from "@openvolt/ui/components/button";
import { ArrowLeft } from "lucide-react";

import { texts } from "./texts";

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="-ml-3"
      aria-label={texts.panel.back}
      onClick={onClick}
    >
      <ArrowLeft aria-hidden className="size-5" />
    </Button>
  );
}
