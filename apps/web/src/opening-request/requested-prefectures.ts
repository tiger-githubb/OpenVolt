import { useSyncExternalStore } from "react";
import * as z from "zod/mini";

import { createStoredText } from "../stored-text";

const storedIds = createStoredText("ezo.opening-requests");

function parseIds(text: string | null) {
  try {
    return z.array(z.string()).parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}

export function saveRequestedPrefecture(prefectureId: string) {
  const ids = new Set(parseIds(storedIds.read())).add(prefectureId);
  storedIds.write(JSON.stringify([...ids]));
}

/** Ce téléphone a déjà demandé l'ouverture de cette préfecture. */
export function useIsRequested(prefectureId: string) {
  const text = useSyncExternalStore(
    storedIds.subscribe,
    storedIds.read,
    () => null,
  );
  return parseIds(text).includes(prefectureId);
}
