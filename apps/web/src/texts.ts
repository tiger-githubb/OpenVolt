import type { ZoneStatus } from "@openvolt/core/api";
import {
  type Answer,
  MILLISECONDS_PER_MINUTE,
} from "@openvolt/core/confidence";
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
    independence: "Projet indépendant, pas un service officiel.",
  },
  testVersion: "Test, données fictives",
  panel: {
    hide: "Masquer le panneau",
    show: (content: string) => `Afficher le panneau\u00a0: ${content}`,
    back: "Retour",
  },
  tabs: {
    name: "Affichage",
    home: "Ma zone",
    outages: "En ce moment",
  },
  homeZone: {
    change: "Changer de zone",
    define: "Définissez votre zone",
    searchLabel: "Quartier ou préfecture",
    results: "Zones trouvées",
    countResults: (count: number) => {
      if (count === 0) {
        return "Aucune zone trouvée. Essayez un quartier voisin.";
      }
      return count === 1 ? "1 zone trouvée" : `${count} zones trouvées`;
    },
    locate: "Utiliser ma position",
    locating: "Recherche de votre position…",
    positionPrivacy: "Votre position reste sur ce téléphone.",
    positionProblems: {
      denied: {
        title: "Localisation non autorisée",
        advice: "Cherchez votre quartier par son nom.",
      },
      unavailable: {
        title: "Position introuvable",
        advice: "Réessayez, ou cherchez votre quartier par son nom.",
      },
      outside: {
        title: "Vous êtes en dehors des zones d’Ezo",
        advice: "Cherchez un quartier par son nom.",
      },
    },
    nearby: {
      title: "Vous êtes juste à côté d’une zone",
      advice: (zoneName: string) => `La zone la plus proche est ${zoneName}.`,
      show: (zoneName: string) => `Voir ${zoneName}`,
    },
    confirmQuestion: "Est-ce votre zone\u00a0?",
    confirm: "C’est ma zone",
    chooseAnother: "Une autre zone",
  },
  zoneStatus: {
    loading: "Chargement…",
    failed: "État des zones indisponible",
    retry: "Réessayer",
    lockedExplanation: "On ne peut pas encore répondre ici.",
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
    noParticipant: "Pas encore de réponse ici",
    extended: "Grande zone\u00a0: la coupure peut être partielle.",
  },
  outages: {
    title: "Coupures en ce moment",
    list: "Zones coupées",
    none: "Aucune coupure signalée",
    noneExplanation: "Selon les réponses des habitants.",
    search: "Rechercher une zone",
  },
  report: {
    question: "Avez-vous du courant\u00a0?",
    /** Les boutons, selon la dernière réponse de ce téléphone dans la zone. */
    answers: {
      power: { label: "Oui", name: "Oui, j’ai du courant" },
      outage: { label: "Non", name: "Non, pas de courant" },
    },
    answersAfterOutage: {
      power: { label: "C’est revenu", name: "C’est revenu, j’ai du courant" },
      outage: { label: "Toujours pas", name: "Toujours pas de courant" },
    },
    ownPower: "Sans compter groupe, batterie ou solaire.",
    otherZone: "Répondez seulement si vous y êtes.",
    sending: "Envoi…",
    checkBreaker: "Vérifiez aussi votre disjoncteur.",
    correct: "Corriger",
    keep: "Annuler",
    failed: {
      title: "Réponse non envoyée",
      advice: "Vérifiez votre connexion.",
    },
    retry: "Réessayer",
    change: "Modifier",
    refusals: {
      invalid_request: {
        title: "Réponse non reçue",
        advice: "Rechargez la page, puis répondez à nouveau.",
      },
      unknown_zone: {
        title: "Cette zone n’existe plus",
        advice: "Rechargez la page, puis choisissez une autre zone.",
      },
      invalid_age: {
        title: "Votre réponse est trop ancienne",
        advice: "Répondez à nouveau.",
      },
      reports_suspended: {
        title: "Les réponses sont suspendues",
        advice: "La carte reste consultable.",
      },
      zone_locked: {
        title: "Cette zone n’est pas encore ouverte",
        advice: "On ne peut pas encore répondre ici.",
      },
      invalid_replacement: {
        title: "Cette réponse ne peut plus être corrigée",
        advice: "Répondez à nouveau.",
      },
      zone_limit_reached: {
        title: "Vous avez déjà répondu pour 3\u00a0zones",
        advice: "Réessayez dans une heure.",
      },
    },
  },
  openingRequest: {
    send: "Demander l’ouverture",
    privacy: "Aucun nom ni numéro de téléphone n’est demandé.",
    sending: "Envoi de votre demande…",
    accepted: {
      title: "Votre demande est enregistrée",
      advice:
        "Elle montre qu’Ezo serait utile ici. Aucune date n’est prévue pour l’ouverture.",
    },
    failed: {
      title: "Votre demande n’a pas pu être envoyée",
      advice:
        "Vérifiez votre connexion, puis réessayez. Votre demande ne comptera qu’une fois.",
    },
    retry: "Réessayer",
    refusals: {
      invalid_request: {
        title: "Votre demande n’a pas été comprise",
        advice: "Rechargez la page, puis demandez à nouveau l’ouverture.",
      },
      unknown_prefecture: {
        title: "Cette préfecture n’existe plus",
        advice: "Rechargez la page, puis choisissez une autre zone.",
      },
      prefecture_open: {
        title: "Cette préfecture est déjà ouverte",
        advice:
          "La carte l’affichera dans quelques minutes. Vous pourrez alors répondre.",
      },
    },
  },
  legend: {
    title: "Légende et infos",
    name: "Légende",
    shades: "Plus la couleur est forte, plus il y a de réponses.",
    outlines: "Contours simplifiés.",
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
    showHome: "Voir Ma zone sur la carte",
    homeMarker: (zoneName: string) => `Ma zone\u00a0: ${zoneName}`,
    provisionalLimits: "Limites provisoires",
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
    ? `Lomé, ${zone.prefecture}`
    : zone.prefecture;
}

export function describeState({ state, isPartial }: ZoneStatus) {
  return isPartial
    ? texts.zoneStatus.partialOutage
    : texts.zoneStatus.states[state];
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** Par exemple « il y a 6 min », « il y a 1 h 10 » ou « il y a 3 jours ». */
export function describeAge(time: number, now: number) {
  const minutes = Math.floor((now - time) / MILLISECONDS_PER_MINUTE);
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

/** De quand datent les données affichées. */
export function describeDataAge(time: number, now: number) {
  return `Pas à jour, dernières données ${describeAge(time, now)}`;
}

type AnswerGroup = ZoneStatus["outage"];

function describeLastAge({ lastObservedAt }: AnswerGroup, now: number) {
  if (!lastObservedAt) {
    return "";
  }
  return `, ${describeAge(Date.parse(lastObservedAt), now)}`;
}

/** Pour la liste des coupures : l'état et son ancienneté suffisent. */
export function describeOutage(status: ZoneStatus, now: number) {
  return `${describeState(status)}${describeLastAge(status.outage, now)}`;
}

export function describeAnswers(group: AnswerGroup, now: number) {
  const { count } = group;
  return `${count}\u00a0${count === 1 ? "réponse" : "réponses"}${describeLastAge(group, now)}`;
}

const ANSWER_MEANINGS: Record<Answer, string> = {
  power: "courant disponible",
  outage: "pas de courant",
};

/** La réponse donnée sur ce téléphone. */
export function describeOwnAnswer(answer: Answer) {
  return `Vous\u00a0: ${ANSWER_MEANINGS[answer]}`;
}

/** Les réponses qui ne vont pas dans le sens de l'état affiché. */
export function describeContraryAnswers(group: AnswerGroup, now: number) {
  const { count } = group;
  return `${count}\u00a0${count === 1 ? "réponse contraire" : "réponses contraires"}${describeLastAge(group, now)}`;
}

export function describeLastReport(
  { answer, observedAt }: NonNullable<ZoneStatus["lastReport"]>,
  now: number,
) {
  return `Dernière réponse\u00a0: ${ANSWER_MEANINGS[answer]}, ${describeAge(Date.parse(observedAt), now)}`;
}
