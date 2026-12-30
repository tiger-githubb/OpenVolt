const LONGEST_DELAY_MILLISECONDS = 10 * 60_000;
const LONGEST_RECONNECTION_DELAY_MILLISECONDS = 3_000;
/** Part ajoutée au hasard, pour que les téléphones ne reviennent pas ensemble. */
const RETRY_SPREAD = 0.2;

/** Après des erreurs, attend deux fois plus à chaque fois, jusqu'à un plafond. */
function findDelay(periodMilliseconds: number, failures: number) {
  if (failures === 0) {
    return periodMilliseconds;
  }
  const delay = Math.min(
    periodMilliseconds * 2 ** failures,
    LONGEST_DELAY_MILLISECONDS,
  );
  return delay * (1 + Math.random() * RETRY_SPREAD);
}

/**
 * Relance `load` à intervalle régulier, un seul appel à la fois. S'arrête quand
 * l'onglet est caché et reprend à son retour, aussitôt si le délai est passé.
 */
export function createRefresher(
  load: () => Promise<void>,
  initialPeriodMilliseconds: number,
) {
  let periodMilliseconds = initialPeriodMilliseconds;
  let delay = 0;
  let failures = 0;
  /** À l'heure du téléphone : seul le temps écoulé compte ici. */
  let lastStart = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isLoading = false;
  let isStarted = false;

  const schedule = () => {
    clearTimeout(timer);
    if (!isStarted || isLoading || document.hidden) {
      return;
    }
    // Si l'heure du téléphone a reculé, on n'attend pas plus que le délai.
    const elapsed = Math.max(0, Date.now() - lastStart);
    timer = setTimeout(() => void refresh(), Math.max(0, delay - elapsed));
  };

  const refresh = async () => {
    clearTimeout(timer);
    if (isLoading) {
      return;
    }
    isLoading = true;
    lastStart = Date.now();
    try {
      await load();
      failures = 0;
    } catch {
      failures += 1;
    }
    isLoading = false;
    delay = findDelay(periodMilliseconds, failures);
    schedule();
  };

  /** Le réseau revient souvent pour tout un quartier à la fois. */
  const reconnect = () => {
    if (failures > 0) {
      failures = 0;
      lastStart = Date.now();
      delay = Math.random() * LONGEST_RECONNECTION_DELAY_MILLISECONDS;
      schedule();
    }
  };

  return {
    start: () => {
      isStarted = true;
      document.addEventListener("visibilitychange", schedule);
      addEventListener("online", reconnect);
      // Par un minuteur : un arrêt immédiat n'envoie alors aucune requête.
      schedule();
    },
    stop: () => {
      isStarted = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      removeEventListener("online", reconnect);
    },
    refresh,
    setPeriod: (milliseconds: number) => {
      if (milliseconds === periodMilliseconds) {
        return;
      }
      periodMilliseconds = milliseconds;
      // Le premier chargement et un ralentissement en cours gardent leur délai.
      if (delay > 0 && failures === 0) {
        delay = milliseconds;
        schedule();
      }
    },
  };
}
