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
