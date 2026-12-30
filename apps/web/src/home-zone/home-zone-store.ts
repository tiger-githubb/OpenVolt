import { type Zone, zones } from "@openvolt/core/zones";
import { useSyncExternalStore } from "react";

/** Nom définitif : le changer ferait perdre leur zone aux personnes. */
const STORAGE_KEY = "ezo.home-zone";

const listeners = new Set<() => void>();
/** Le choix de cette visite, si le navigateur refuse de le retenir. */
let unsavedZone: Zone | undefined;

function readStoredId() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Un contenu qui n'est pas une zone connue est ignoré : on redemande la zone. */
function readHomeZone(): Zone | null {
  const id = readStoredId();
  return unsavedZone ?? zones.find((zone) => zone.id === id) ?? null;
}

export function saveHomeZone(zone: Zone) {
  try {
    localStorage.setItem(STORAGE_KEY, zone.id);
    unsavedZone = undefined;
  } catch {
    unsavedZone = zone;
  }
  listeners.forEach((notify) => {
    notify();
  });
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  // Un autre onglet d'Ezo peut changer la zone.
  addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    removeEventListener("storage", notify);
  };
}

/**
 * Ma zone, ou `null` si elle reste à définir. `undefined` pendant le rendu du
 * fichier HTML, qui ne connaît pas encore ce téléphone.
 */
export function useHomeZone(): Zone | null | undefined {
  return useSyncExternalStore(subscribe, readHomeZone, () => undefined);
}
