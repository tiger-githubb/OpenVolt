import { Button } from "@openvolt/ui/components/button";
import { ScriptOnce } from "@tanstack/react-router";
import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

import { createStoredText } from "./stored-text";
import { texts } from "./texts";

const STORAGE_KEY = "ezo.theme";
const DARK = "dark";

const storedTheme = createStoredText(STORAGE_KEY);

/** Remet le thème choisi avant l'affichage. Clair sans choix, même si le téléphone est en sombre. */
export function ThemeScript() {
  return (
    <ScriptOnce>
      {`try{if(localStorage.getItem("${STORAGE_KEY}")==="${DARK}")document.documentElement.classList.add("${DARK}")}catch{}`}
    </ScriptOnce>
  );
}

export function ThemeButton() {
  const isDark = useSyncExternalStore(
    storedTheme.subscribe,
    () => storedTheme.read() === DARK,
    () => false,
  );
  useEffect(() => {
    document.documentElement.classList.toggle(DARK, isDark);
  }, [isDark]);
  const name = isDark ? texts.theme.useLight : texts.theme.useDark;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={name}
      title={name}
      onClick={() => {
        storedTheme.write(isDark ? "light" : DARK);
      }}
    >
      {isDark ? (
        <Sun aria-hidden className="size-5" />
      ) : (
        <Moon aria-hidden className="size-5" />
      )}
    </Button>
  );
}
