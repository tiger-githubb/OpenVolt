import type { ZoneStatus } from "@openvolt/core/api";
import type { Answer } from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";

/** Tous les textes affichés, réunis ici pour pouvoir être traduits. */
export const texts = {
  app: {
    name: "Ezo",
    title: "Ezo, la carte des coupures d’électricité au Togo",
    description:
      "Ezo aide à savoir si une coupure touche seulement chez vous ou tout le quartier.",
  },
  home: {
    question: "Est-ce seulement chez moi, ou tout le quartier\u00a0?",
    projectLink: "Voir le projet sur GitHub",
    independence:
      "Ezo est un projet indépendant. Ce n’est pas un service officiel.",
  },
  homeZone: {
    name: "Ma zone",
    change: "Changer de zone",
    keep: (zoneName: string) => `Garder ${zoneName}`,
    title: "Définissez votre zone",
    searchLabel: "Votre quartier ou votre préfecture",
    searchExample: "Par exemple\u00a0: Bè-Kpota",
    showMap: "Voir la carte",
    results: "Zones trouvées",
    countResults: (count: number) => {
      if (count === 0) {
        return "Aucune zone trouvée. Essayez un quartier voisin ou votre préfecture.";
      }
      return count === 1 ? "1 zone trouvée" : `${count} zones trouvées`;
    },
    locate: "Utiliser ma position",
    locating: "Recherche de votre position…",
    positionPrivacy: "Votre position reste sur ce téléphone.",
    positionProblems: {
      denied: {
        title: "La localisation n’est pas autorisée",
        advice:
          "Cherchez votre quartier par son nom ou touchez-le sur la carte.",
      },
      unavailable: {
        title: "Votre position n’a pas pu être trouvée",
        advice:
          "Réessayez, cherchez votre quartier par son nom ou touchez-le sur la carte.",
      },
      outside: {
        title: "Vous êtes en dehors des zones d’Ezo",
        advice:
          "Cherchez par son nom le quartier qui vous intéresse ou touchez-le sur la carte.",
      },
    },
    mapHint: "Vous pouvez aussi toucher votre zone sur la carte.",
    lockedExplanation:
      "Vous pouvez choisir cette zone et consulter la carte. Les réponses des habitants n’y sont pas encore acceptées.",
    confirmQuestion: "Est-ce votre zone\u00a0?",
    confirm: "C’est ma zone",
    chooseAnother: "Choisir une autre zone",
  },
  zoneStatus: {
    otherZone: "Autre zone",
    backHome: "Revenir à Ma zone",
    loading: "Chargement de l’état des zones…",
    failed: "L’état des zones n’a pas pu être chargé",
    retry: "Réessayer",
    unknown: "On ne sait pas s’il y a du courant.",
    states: {
      no_information: "Aucune information",
      outage_unconfirmed: "Coupure à confirmer",
      outage_likely: "Coupure probable",
      power_unconfirmed: "Électricité à confirmer",
      power_available: "Électricité disponible",
    },
    partialOutage: "Coupure probable, partielle",
    returnToConfirm: "Retour de l’électricité à confirmer",
    noParticipant: "Pas encore de participants ici",
    noRecentReport: "Pas d’information récente",
    extended:
      "Zone étendue\u00a0: une coupure peut n’en toucher qu’une partie.",
    provisional: "Les limites de cette zone sont provisoires.",
  },
  legend: {
    title: "Comprendre les couleurs",
    name: "Légende",
    shades: "Une couleur plus soutenue indique plus de réponses.",
  },
  map: {
    name: "Carte de Lomé et de ses environs",
    keyboardHelp:
      "Utilisez les flèches pour déplacer la carte, plus et moins pour zoomer.",
    loading: "Chargement de la carte…",
    failed: "La carte n’a pas pu être chargée.",
    retry: "Réessayer",
    zoomIn: "Zoomer",
    zoomOut: "Dézoomer",
    showTogo: "Voir tout le Togo",
    backToLome: "Revenir à Lomé",
    sourcesChanged: ", contours simplifiés",
    homeMarker: (zoneName: string) => `Ma zone\u00a0: ${zoneName}`,
    provisionalLimits: "Limites provisoires, à vérifier",
    locked: "Pas encore ouvert",
    ghana: "Ghana",
    benin: "Bénin",
    burkinaFaso: "Burkina Faso",
    gulfOfGuinea: "Golfe de Guinée",
  },
  notFound: {
    title: "Page introuvable",
    explanation: "Cette adresse ne correspond à aucune page d’Ezo.",
    homeLink: "Revenir à l’accueil",
  },
};

/** Où se trouve une zone, pour distinguer deux noms qui se ressemblent. */
export function describePlace(zone: Zone) {
  if (zone.kind === "prefecture") {
    return "Préfecture";
  }
  // Seule la ville de Lomé vient d'OpenStreetMap.
  return zone.source === "openstreetmap"
    ? `Ville de Lomé, préfecture\u00a0: ${zone.prefecture}`
    : `Préfecture\u00a0: ${zone.prefecture}`;
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Par exemple « il y a 6 min », « il y a 1 h 10 » ou « il y a 3 jours ». */
function describeAge(time: string, now: number) {
  const minutes = Math.floor((now - Date.parse(time)) / 60_000);
  if (minutes < 1) {
    return "à l’instant";
  }
  if (minutes < MINUTES_PER_HOUR) {
    return `il y a ${minutes}\u00a0min`;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const remainder = minutes % MINUTES_PER_HOUR;
  // Les réponses qui comptent ont moins de 2 heures : là, 10 minutes importent.
  if (hours < 2 && remainder > 0) {
    return `il y a ${hours}\u00a0h\u00a0${String(remainder).padStart(2, "0")}`;
  }
  if (minutes < MINUTES_PER_DAY) {
    return `il y a ${hours}\u00a0h`;
  }
  const days = Math.floor(minutes / MINUTES_PER_DAY);
  return `il y a ${days}\u00a0${days === 1 ? "jour" : "jours"}`;
}

type AnswerGroup = ZoneStatus["outage"];

function describeLastAge({ count, lastObservedAt }: AnswerGroup, now: number) {
  if (!lastObservedAt) {
    return "";
  }
  const age = describeAge(lastObservedAt, now);
  return count === 1 ? `, ${age}` : `, la dernière ${age}`;
}

export function describeAnswers(group: AnswerGroup, now: number) {
  const { count } = group;
  return `${count}\u00a0${count === 1 ? "réponse" : "réponses"}${describeLastAge(group, now)}`;
}

/** Les réponses qui ne vont pas dans le sens de l'état affiché. */
export function describeContraryAnswers(
  answer: Answer,
  group: AnswerGroup,
  now: number,
) {
  const { count } = group;
  const isSingle = count === 1;
  const subject = isSingle
    ? "1\u00a0réponse contraire"
    : `${count}\u00a0réponses contraires`;
  const meaning =
    answer === "power"
      ? `${isSingle ? "indique" : "indiquent"} du courant`
      : `${isSingle ? "signale" : "signalent"} une absence de courant`;
  return `${subject} ${meaning}${describeLastAge(group, now)}`;
}

export function describeLastReport(
  { answer, observedAt }: NonNullable<ZoneStatus["lastReport"]>,
  now: number,
) {
  const meaning = answer === "power" ? "courant disponible" : "pas de courant";
  return `Dernière réponse\u00a0: ${meaning}, ${describeAge(observedAt, now)}`;
}
