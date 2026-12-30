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
    independence:
      "Ezo est un projet indépendant. Ce n’est pas un service officiel.",
  },
  tabs: {
    name: "Affichage",
    home: "Ma zone",
    outages: "En ce moment",
  },
  homeZone: {
    change: "Changer de zone",
    keep: (zoneName: string) => `Garder ${zoneName}`,
    /** Les textes de la recherche, selon ce qu'on cherche. */
    purposes: {
      home: {
        title: "Définissez votre zone",
        searchLabel: "Votre quartier ou votre préfecture",
        mapHint: "Vous pouvez aussi toucher votre zone sur la carte.",
      },
      visit: {
        title: "Voir une autre zone",
        searchLabel: "Quartier ou préfecture",
        mapHint: "Vous pouvez aussi toucher une zone sur la carte.",
      },
    },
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
    nearby: {
      title: "Vous êtes juste à côté d’une zone",
      advice: (zoneName: string) => `La zone la plus proche est ${zoneName}.`,
      show: (zoneName: string) => `Voir ${zoneName}`,
    },
    lockedExplanation:
      "Vous pouvez choisir cette zone et consulter la carte. Les réponses des habitants n’y sont pas encore acceptées.",
    confirmQuestion: "Est-ce votre zone\u00a0?",
    confirm: "C’est ma zone",
    chooseAnother: "Choisir une autre zone",
  },
  zoneStatus: {
    otherZone: "Autre zone",
    visitAnother: "Voir une autre zone",
    backHome: "Revenir à Ma zone",
    loading: "Chargement de l’état des zones…",
    failed: "L’état des zones n’a pas pu être chargé",
    retry: "Réessayer",
    outdated: "Les données ne sont plus à jour.",
    lockedExplanation:
      "Les réponses des habitants n’y sont pas encore acceptées. Vous pouvez consulter le reste de la carte.",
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
  outages: {
    title: "Coupures en ce moment",
    list: "Zones coupées",
    none: "Aucune coupure signalée",
    noneExplanation:
      "Cela ne veut pas dire qu’il y a du courant partout\u00a0: Ezo dépend des réponses des habitants.",
    backToList: "Revenir à la liste",
  },
  report: {
    question: "Avez-vous du courant en ce moment\u00a0?",
    /** Les boutons, selon la dernière réponse de ce téléphone dans la zone. */
    answers: { power: "Oui, j’ai du courant", outage: "Non, pas de courant" },
    answersAfterOutage: {
      power: "Le courant est revenu",
      outage: "Toujours pas de courant",
    },
    ownPower: (outageLabel: string) =>
      `Avec un groupe, une batterie ou du solaire, répondez «\u00a0${outageLabel}\u00a0» si le réseau public est coupé.`,
    otherZone:
      "Répondez seulement si vous constatez vous-même la situation dans cette zone.",
    sending: "Envoi de votre réponse…",
    accepted: "Votre réponse est prise en compte",
    checkBreaker:
      "Pour l’instant, vous êtes la seule personne à le signaler ici. Vérifiez votre disjoncteur\u00a0: le problème vient peut-être de chez vous.",
    correct: "Corriger ma réponse",
    keep: "Garder ma réponse",
    /** On ne sait pas toujours si l'envoi est arrivé : ne pas l'affirmer. */
    waiting: {
      title: "Sera envoyé quand vous rouvrirez Ezo",
      advice:
        "L’envoi n’est pas confirmé. Votre réponse est gardée sur ce téléphone et ne comptera qu’une fois. Si vous laissez Ezo ouvert, il réessaie tout seul.",
    },
    /** Quand le navigateur refuse de garder la réponse. */
    failed: {
      title: "Votre réponse n’a pas pu être envoyée",
      advice:
        "Laissez cette page ouverte\u00a0: Ezo réessaie tout seul. Votre réponse ne comptera qu’une fois.",
    },
    /** Ce qu'est devenue une réponse qui n'attend plus. */
    news: {
      late: {
        title: "Votre réponse est enregistrée",
        advice:
          "Elle date de plus de 2\u00a0h\u00a0: elle complète l’historique, sans changer la carte.",
      },
      expired: {
        title: "Votre réponse ne sera plus envoyée",
        advice:
          "D’après l’heure de ce téléphone, elle date de plus de 24\u00a0h. Répondez à nouveau, selon ce que vous constatez maintenant.",
      },
      undated: {
        title: "Votre réponse ne sera plus envoyée",
        advice:
          "L’heure de ce téléphone a changé\u00a0: Ezo ne sait plus de quand date votre réponse. Répondez à nouveau, selon ce que vous constatez maintenant.",
      },
    },
    dismiss: "J’ai compris",
    retry: "Réessayer",
    change: "Changer de réponse",
    refusals: {
      invalid_request: {
        title: "Votre réponse n’a pas été comprise",
        advice: "Rechargez la page, puis répondez à nouveau.",
      },
      unknown_zone: {
        title: "Cette zone n’existe plus",
        advice: "Rechargez la page, puis choisissez une autre zone.",
      },
      invalid_age: {
        title: "Votre réponse est trop ancienne",
        advice: "Répondez à nouveau, selon ce que vous constatez maintenant.",
      },
      reports_suspended: {
        title: "Les réponses sont suspendues",
        advice:
          "Ezo n’accepte pas de réponses pour le moment. Vous pouvez toujours consulter la carte.",
      },
      zone_locked: {
        title: "Cette zone n’est pas encore ouverte",
        advice: "Les réponses des habitants n’y sont pas acceptées.",
      },
      invalid_replacement: {
        title: "Cette réponse ne peut plus être corrigée",
        advice: "Répondez à nouveau, selon ce que vous constatez maintenant.",
      },
      zone_limit_reached: {
        title: "Vous avez déjà répondu pour 3\u00a0zones",
        advice:
          "C’est le maximum en une heure. Vous pourrez répondre ici un peu plus tard.",
      },
    },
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
    showHome: "Voir Ma zone sur la carte",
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
  return `Mise à jour ${describeAge(time, now)}`;
}

type AnswerGroup = ZoneStatus["outage"];

function describeLastAge({ count, lastObservedAt }: AnswerGroup, now: number) {
  if (!lastObservedAt) {
    return "";
  }
  const age = describeAge(Date.parse(lastObservedAt), now);
  return count === 1 ? `, ${age}` : `, la dernière ${age}`;
}

export function describeAnswers(group: AnswerGroup, now: number) {
  const { count } = group;
  return `${count}\u00a0${count === 1 ? "réponse" : "réponses"}${describeLastAge(group, now)}`;
}

const ANSWER_MEANINGS: Record<
  Answer,
  { own: string; last: string; oneContrary: string; manyContrary: string }
> = {
  power: {
    own: "Courant disponible",
    last: "courant disponible",
    oneContrary: "réponse contraire indique du courant",
    manyContrary: "réponses contraires indiquent du courant",
  },
  outage: {
    own: "Pas de courant",
    last: "pas de courant",
    oneContrary: "réponse contraire signale une absence de courant",
    manyContrary: "réponses contraires signalent une absence de courant",
  },
};

/** La réponse donnée sur ce téléphone. */
export function describeOwnAnswer(
  answer: Answer,
  observedAt: number,
  now: number,
) {
  return `${ANSWER_MEANINGS[answer].own}, ${describeAge(observedAt, now)}.`;
}

/** La réponse dont on annonce le sort, avec sa zone : ce n'est pas toujours la fiche ouverte. */
export function describeNewsReport(
  { answer, observedAt }: { answer: Answer; observedAt: number },
  { zoneName, now }: { zoneName: string | undefined; now: number | undefined },
) {
  const place = zoneName ? ` pour ${zoneName}` : "";
  const age = now === undefined ? "" : `, ${describeAge(observedAt, now)}`;
  return `Votre réponse${place}\u00a0: ${ANSWER_MEANINGS[answer].last}${age}.`;
}

/** Les réponses qui ne vont pas dans le sens de l'état affiché. */
export function describeContraryAnswers(
  answer: Answer,
  group: AnswerGroup,
  now: number,
) {
  const { oneContrary, manyContrary } = ANSWER_MEANINGS[answer];
  const { count } = group;
  return `${count}\u00a0${count === 1 ? oneContrary : manyContrary}${describeLastAge(group, now)}`;
}

export function describeLastReport(
  { answer, observedAt }: NonNullable<ZoneStatus["lastReport"]>,
  now: number,
) {
  return `Dernière réponse\u00a0: ${ANSWER_MEANINGS[answer].last}, ${describeAge(Date.parse(observedAt), now)}`;
}
