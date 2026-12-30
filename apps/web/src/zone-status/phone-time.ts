import { useEffect, useState } from "react";

const CLOCK_STEP_MILLISECONDS = 15_000;

/** L'heure du téléphone, relue régulièrement pour que l'ancienneté avance. */
export function usePhoneTime() {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => {
    const update = () => {
      setTime(Date.now());
    };
    const timer = setInterval(update, CLOCK_STEP_MILLISECONDS);
    // Un onglet caché s'endort : à son retour, l'ancienneté a beaucoup changé.
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return time;
}
