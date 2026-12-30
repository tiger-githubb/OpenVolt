/**
 * Un texte gardé sur ce téléphone, ou le temps de la visite si le navigateur
 * refuse de le retenir. Son contenu est à valider par ce qui le lit.
 */
export function createStoredText(key: string) {
  const listeners = new Set<() => void>();
  let unsaved: string | null | undefined;

  const read = () => {
    if (unsaved !== undefined) {
      return unsaved;
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };

  /** `null` ne laisse rien sur le téléphone. */
  const write = (text: string | null) => {
    try {
      if (text === null) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, text);
      }
      unsaved = undefined;
    } catch {
      unsaved = text;
    }
    listeners.forEach((notify) => {
      notify();
    });
  };

  const subscribe = (notify: () => void) => {
    listeners.add(notify);
    // Un autre onglet d'Ezo peut changer ce texte.
    addEventListener("storage", notify);
    return () => {
      listeners.delete(notify);
      removeEventListener("storage", notify);
    };
  };

  /** Faux si le texte ne tiendra que le temps de la visite. */
  const isKept = () => unsaved === undefined;

  return { read, write, subscribe, isKept };
}
