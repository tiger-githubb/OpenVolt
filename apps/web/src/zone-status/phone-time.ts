import { useEffect, useState } from "react";

const CLOCK_STEP_MILLISECONDS = 15_000;

/** L'heure du téléphone, relue régulièrement pour que l'ancienneté avance. */
export function usePhoneTime() {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setTime(Date.now());
    }, CLOCK_STEP_MILLISECONDS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return time;
}
