import type { DetailedReport, SignInProblem } from "@openvolt/core/admin";

import { describeAge } from "../texts";

/** À part de `texts.ts`, pour ne pas alourdir la page des habitants. */
export const dashboardTexts = {
  title: "Tableau de bord",
  loading: "Chargement du tableau de bord…",
  signedOut: {
    explanation: "Cette page est réservée aux mainteneurs d’Ezo.",
    signIn: "Se connecter avec GitHub",
  },
  problems: {
    refused: {
      title: "Ce compte n’a pas accès au tableau de bord",
      advice: "Connectez-vous avec le compte GitHub d’un mainteneur.",
    },
    failed: {
      title: "La connexion n’a pas abouti",
      advice: "Elle a été annulée ou a pris trop de temps. Réessayez.",
    },
    unavailable: {
      title: "La connexion n’est pas disponible",
      advice: "Elle n’est pas encore configurée sur ce site.",
    },
  } satisfies Record<SignInProblem, { title: string; advice: string }>,
  signOut: "Se déconnecter",
  refresh: "Actualiser",
  failed: {
    title: "Le tableau de bord n’a pas pu être chargé",
    advice: "Vérifiez votre connexion, puis réessayez.",
  },
  stale: {
    title: "La dernière action n’a pas abouti",
    advice: "Ces données peuvent être anciennes. Réessayez.",
  },
  retry: "Réessayer",
  suspension: {
    open: {
      title: "Les signalements sont ouverts",
      explanation:
        "Les habitants peuvent répondre dans les zones ouvertes. Après une reprise, leur carte suit dans une minute au plus.",
      action: "Suspendre tous les signalements",
    },
    suspended: {
      title: "Les signalements sont suspendus",
      explanation:
        "Toute nouvelle réponse est refusée. La carte reste consultable et l’explique aux habitants, avec une minute de retard au plus. Une page déjà ouverte le montre à sa prochaine mise à jour.",
      action: "Reprendre les signalements",
    },
    confirmation: {
      title: "Suspendre tous les signalements\u00a0?",
      explanation:
        "Plus personne ne pourra répondre, dans aucune zone, jusqu’à la reprise. La carte restera consultable, mais après 2\u00a0heures, plus aucune zone n’aura d’information récente.",
      confirm: "Suspendre",
      cancel: "Annuler",
    },
  },
  reports: {
    title: "Derniers signalements",
    none: "Aucun signalement pour le moment.",
    more: "Afficher les signalements précédents",
    answers: {
      outage: "Pas de courant",
      power: "Courant disponible",
    } satisfies Record<DetailedReport["answer"], string>,
    considerations: {
      counted: "Compté",
      late: "Tardif",
      replaced: "Remplacé",
    } satisfies Record<DetailedReport["consideration"], string>,
    explanation:
      "Tardif\u00a0: reçu trop tard pour changer la carte. Remplacé\u00a0: corrigé par la même personne. Masqué\u00a0: retiré de la carte par un mainteneur.",
    hidden: "Masqué",
    hide: "Masquer",
    restore: "Rétablir",
    /** Le début reprend le texte visible du bouton. */
    describeAction: (action: string, zoneName: string, times: string) =>
      `${action} le signalement de ${zoneName}. ${times}`,
    /** Le cache public dure une minute. */
    changed: {
      hidden:
        "Signalement masqué. La carte des habitants suivra dans une minute au plus. Une page déjà ouverte attend sa prochaine mise à jour.",
      restored:
        "Signalement rétabli. La carte des habitants suivra dans une minute au plus. Une page déjà ouverte attend sa prochaine mise à jour.",
    },
    phone: (shortCode: string) => `Téléphone ${shortCode}…`,
    erasedPhone: "Code du téléphone effacé",
  },
  zones: {
    title: "État des zones",
    jump: "Aller à l’état des zones",
    none: "Aucune zone n’a de réponse récente.",
    silent: (count: number) =>
      `Aucune information\u00a0: ${count} ${count === 1 ? "zone" : "zones"}`,
  },
};

/** L'heure du constat n'est utile que si l'envoi a attendu. */
export function describeReportTimes(report: DetailedReport, now: number) {
  const received = describeAge(Date.parse(report.receivedAt), now);
  const observed = describeAge(Date.parse(report.observedAt), now);
  return observed === received
    ? `Reçu ${received}`
    : `Reçu ${received}, constaté ${observed}`;
}
