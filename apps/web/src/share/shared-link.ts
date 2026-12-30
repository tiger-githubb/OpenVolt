import { type Zone, zones } from "@openvolt/core/zones";
import { useMemo, useSyncExternalStore } from "react";

/** Ce que désigne l'adresse de la page. Son contenu peut venir de n'importe qui. */
export type SharedLink = { name: "zone"; zone: Zone } | { name: "unknown" };

const listeners = new Set<() => void>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  // Un lien ouvert pendant la visite, ou le bouton Retour.
  addEventListener("hashchange", notify);
  return () => {
    listeners.delete(notify);
    removeEventListener("hashchange", notify);
  };
}

function parseLink(hash: string): SharedLink | undefined {
  if (!hash) {
    return undefined;
  }
  const zone = zones.find(({ id }) => hash === `#${id}`);
  return zone ? { name: "zone", zone } : { name: "unknown" };
}

/** Le lien partagé qui a ouvert la page, tant qu'il n'est pas traité. */
export function useSharedLink() {
  const hash = useSyncExternalStore(
    subscribe,
    () => location.hash,
    () => "",
  );
  return useMemo(() => parseLink(hash), [hash]);
}

/** Retire la zone de l'adresse : le lien ne reviendra pas à la prochaine visite. */
export function clearSharedLink() {
  if (!location.hash) {
    return;
  }
  history.replaceState(history.state, "", location.pathname + location.search);
  listeners.forEach((notify) => {
    notify();
  });
}

/**
 * L'adresse d'une zone. Ce qui suit le `#` n'est pas envoyé au serveur, et
 * l'identifiant reste le même si le nom de la zone change.
 */
export function buildZoneLink(zone: Zone) {
  return `${location.origin}/#${zone.id}`;
}
