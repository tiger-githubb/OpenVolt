import { useEffect, useRef } from "react";

/** Après un geste, annonce ce qui vient d'apparaître et y ramène le clavier. */
export function useArrivalFocus<T extends HTMLElement>({
  takesFocus,
}: {
  takesFocus: boolean;
}) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (takesFocus) {
      ref.current?.focus();
    }
  }, [takesFocus]);
  return ref;
}
