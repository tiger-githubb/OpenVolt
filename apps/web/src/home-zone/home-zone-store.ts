import { type Zone, zones } from "@openvolt/core/zones";
import { useSyncExternalStore } from "react";

import { createStoredText } from "../stored-text";

/** Nom définitif : le changer ferait perdre leur zone aux personnes. */
const storedId = createStoredText("ezo.home-zone");

/** Un contenu qui n'est pas une zone connue est ignoré : on redemande la zone. */
function readHomeZone(): Zone | null {
  const id = storedId.read();
  return zones.find((zone) => zone.id === id) ?? null;
}

export function saveHomeZone(zone: Zone) {
  storedId.write(zone.id);
}

/**
 * Ma zone, ou `null` si elle reste à définir. `undefined` pendant le rendu du
 * fichier HTML, qui ne connaît pas encore ce téléphone.
 */
export function useHomeZone(): Zone | null | undefined {
  return useSyncExternalStore(
    storedId.subscribe,
    readHomeZone,
    () => undefined,
  );
}
