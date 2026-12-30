import { LoaderCircle } from "lucide-react";

/** Accompagne toujours un texte, qui dit ce qu'on attend. */
export function LoadingIcon(props: { "data-icon"?: "inline-start" }) {
  return (
    <LoaderCircle aria-hidden className="size-4 animate-spin" {...props} />
  );
}
