import {
  ENOUGH_ANSWERS,
  REPORT_LIFETIME_MINUTES,
} from "@openvolt/core/confidence";

import { texts } from "../texts";

const { states } = texts.zoneStatus;
const { answers } = texts.report;
const LIFETIME_HOURS = REPORT_LIFETIME_MINUTES / 60;

/** Durées promises aux habitants : partie 6 de docs/brief-v1.md. */
const PHONE_CODE_DAYS = 21;
const PHONE_CODE_WITH_BACKUPS_DAYS = 30;

/** Les textes de la page, à part pour ne pas alourdir celle de la carte. */
export const howItWorksTexts = {
  title: "Comment ça marche",
  back: "Revenir à la carte",
  introduction:
    "Les habitants disent s’ils ont du courant. Ezo compte leurs réponses et montre l’état de chaque zone sur la carte.",
  rules: {
    title: "Comment un état est décidé",
    list: [
      `Dès la première réponse «\u00a0${answers.outage}\u00a0»\u00a0: «\u00a0${states.outage_unconfirmed}\u00a0». Le problème vient peut-être d’un seul logement.`,
      `À partir de ${ENOUGH_ANSWERS}\u00a0réponses\u00a0: «\u00a0${states.outage_likely}\u00a0».`,
      `Pour les réponses «\u00a0${answers.power}\u00a0», c’est pareil\u00a0: «\u00a0${states.power_unconfirmed}\u00a0», puis «\u00a0${states.power_available}\u00a0».`,
      "Si les réponses se contredisent, Ezo compare leur nombre et leur heure. La fiche de la zone montre les deux avis.",
      "Chaque téléphone compte une seule fois par zone, avec sa dernière réponse.",
      `Une réponse compte pendant ${LIFETIME_HOURS}\u00a0heures. Sans nouvelle réponse, la zone redevient «\u00a0${states.no_information}\u00a0». Cela ne veut pas dire qu’il y a du courant.`,
    ],
    limit:
      "Ezo ne vérifie pas sur place. Même probable, une coupure n’est pas certaine.",
  },
  example: {
    title: "Un exemple inventé",
    introduction: "Un soir, le courant se coupe dans un quartier.",
    steps: [
      { time: "19\u00a0h\u00a002", event: "Afi répond «\u00a0Non\u00a0»." },
      {
        time: "19\u00a0h\u00a005",
        event: "Kodjo, un voisin, répond «\u00a0Non\u00a0».",
      },
      {
        time: "19\u00a0h\u00a008",
        event: "Une troisième personne répond «\u00a0Non\u00a0».",
      },
    ],
  },
  kept: {
    title: "Ce qu’Ezo garde",
    introduction: "Quand vous répondez, Ezo enregistre\u00a0:",
    list: [
      "la zone et votre réponse\u00a0;",
      "l’heure de votre constat et l’heure de réception\u00a0;",
      "si la réponse a compté sur la carte, a été corrigée ou masquée\u00a0;",
      "un code tiré au hasard, qui distingue votre téléphone des autres, et un numéro d’envoi, pour ne pas compter deux fois la même réponse.",
    ],
    duration: `Le code et le numéro d’envoi sont effacés après ${PHONE_CODE_DAYS}\u00a0jours, et les heures sont arrondies. Au-delà de ${PHONE_CODE_WITH_BACKUPS_DAYS}\u00a0jours, ce code et ce numéro ne peuvent plus être retrouvés, même dans les sauvegardes. Le reste est gardé sans limite de durée, pour étudier les coupures.`,
    openingRequest:
      "Si vous demandez l’ouverture d’une préfecture, Ezo enregistre la préfecture, la date et le même code, effacé dans les mêmes délais.",
    visibility:
      "Tout le monde voit l’état des zones, le nombre de réponses et l’heure de la dernière. Seuls les responsables du projet voient les réponses une par une.",
    location:
      "Ces données sont stockées chez Cloudflare, l’hébergeur d’Ezo, en dehors du Togo.",
  },
  phone: {
    title: "Ce qui reste sur votre téléphone",
    list: [
      "Ma zone\u00a0: Ezo ne reçoit pas ce choix.",
      "Le code de votre téléphone et vos dernières réponses, pour pouvoir les corriger.",
    ],
    erase:
      "Pour les effacer, supprimez les données du site dans votre navigateur.",
  },
  never: {
    title: "Ce qu’Ezo ne garde jamais",
    list: [
      "Votre nom, votre numéro de téléphone et votre adresse\u00a0: Ezo ne les demande pas.",
      "Votre position\u00a0: elle sert à trouver votre zone, sur votre téléphone. Elle n’est jamais envoyée.",
      "Votre adresse IP, le numéro de votre connexion à Internet. Cloudflare la traite quand même, pour acheminer les échanges entre votre téléphone et Ezo.",
    ],
  },
  project: {
    title: "Qui construit Ezo",
    independence:
      "Ezo est construit par OpenVolt, un projet indépendant. Ce n’est pas un service officiel.",
    company:
      "Ezo ne remplace pas votre compagnie d’électricité et ne la prévient pas. Pour un problème ou un danger, contactez-la directement.",
    openSource: "Le code d’Ezo est public.",
    repositoryLink: "Voir le projet sur GitHub",
  },
  maps: {
    title: "D’où viennent les cartes",
    licence: "Licence\u00a0:",
    sources: [
      {
        content: "Quartiers de la ville de Lomé, mer et plans d’eau\u00a0:",
        author: "© les contributeurs d’OpenStreetMap",
        url: "https://www.openstreetmap.org/copyright",
        licence: "ODbL 1.0",
        licenceUrl: "https://opendatacommons.org/licenses/odbl/1-0/",
      },
      {
        content: "Autres cantons et préfectures\u00a0:",
        author: "OCHA, d’après GAUL, sur HDX",
        url: "https://data.humdata.org/dataset/cod-ab-tgo",
        licence: "CC BY-IGO 3.0",
        licenceUrl: "https://creativecommons.org/licenses/by/3.0/igo/",
      },
    ],
    changes:
      "Les contours ont été simplifiés. Les limites en pointillés sont provisoires\u00a0: OpenVolt les a tracées à partir de ces deux sources.",
  },
};
