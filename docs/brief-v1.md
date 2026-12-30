# Ezo : brief V1

**Ezo** est une carte très simple des coupures d'électricité, construite par le projet open source **OpenVolt**. Elle répond d'abord à une question : « Est-ce seulement chez moi, ou tout le quartier ? »

Les termes de ce brief sont définis dans le [glossaire](../GLOSSARY.md). Dépôt : <https://github.com/tiger-githubb/OpenVolt>.

## 1. Principes

- **Simple.** Lisible par quelqu'un qui n'a pas l'habitude des outils numériques.
- **Sans pression.** On peut consulter sans signaler. Aucun compte n'est demandé.
- **Honnête.** L'absence d'information n'est jamais présentée comme une présence de courant.
- **Indépendant et neutre.** Ezo n'est pas un service officiel. Il décrit ce que les habitants observent, sans accuser ni donner de cause non vérifiée.
- **Gratuit.** Budget de 0 $. Aucune ressource payante ni moyen de paiement sans accord.

## 2. Périmètre du jour 1

**Inclus**

- Carte et fiche de zone, avec signalement en un geste.
- Recherche par nom et localisation facultative.
- Mise à jour automatique toutes les minutes.
- Envoi différé quand le réseau est coupé.
- Demande d'ouverture d'une région verrouillée.
- Page « Comment ça marche », avec le lien vers le formulaire des contributeurs.
- Tableau de bord privé des mainteneurs.

**Exclu** : comptes, notifications, statistiques publiques, historique détaillé, coupures programmées, prédictions, application mobile, capteurs, bot WhatsApp, open data.

Ne créer ni dossier vide, ni route factice pour les éléments exclus.

## 3. Carte

- S'ouvre sur le Grand Lomé, ou sur la dernière zone signalée depuis ce téléphone.
- Affiche seulement les zones et leurs noms. Pas de routes, de commerces, ni de bâtiments.
- Permet d'atteindre sa zone en deux clics au maximum depuis la vue de départ.
- Laisse dézoomer vers la Région Maritime, ouverte, puis le reste du Togo, verrouillé.
- Ne charge aucune tuile externe. Le rendu (SVG ou MapLibre) sera choisi pendant la maquette, selon le poids et la fluidité sur un téléphone d'entrée de gamme.

### États affichés

| Couleur               | Texte                  |
| --------------------- | ---------------------- |
| Bleu                  | Électricité disponible |
| Jaune                 | Coupure à confirmer    |
| Orange                | Coupure probable       |
| Blanc                 | Aucune information     |
| Gris, avec un cadenas | Pas encore ouvert      |

La couleur n'est jamais le seul moyen de comprendre un état.

### Fiche d'une zone

> **Bè-Kpota**
> Coupure probable · mis à jour il y a 6 min
> `Signaler une coupure` `Électricité disponible`

- La fiche montre l'état avant de proposer une action.
- Le ton est professionnel et neutre.
- Une phrase courte précise qu'un logement alimenté par un groupe, une batterie ou du solaire doit signaler une coupure si le réseau public est absent.
- Une zone blanche distingue « Pas encore de participants ici » et « Pas d'information récente ».
- Une zone verrouillée propose seulement « Demander l'ouverture ».
- Le nombre de téléphones n'est pas affiché en dessous de 3.

## 4. Zones

| Endroit                     | Zones de départ | Source                                                        |
| --------------------------- | --------------- | ------------------------------------------------------------- |
| Ville de Lomé               | 69 quartiers    | OpenStreetMap, ODbL                                           |
| Reste du Grand Lomé         | 10 cantons      | [HDX](https://data.humdata.org/dataset/cod-ab-tgo), CC BY-IGO |
| Reste de la Région Maritime | 57 cantons      | HDX, CC BY-IGO                                                |

- Les mainteneurs gèrent les contours. Des GeoJSON plus précis seront fournis plus tard.
- Avant utilisation : vérifier que les deux sources s'emboîtent, corriger les noms et accents, simplifier les formes et vérifier les obligations de licence.
- Chaque zone garde un identifiant stable. Si un canton est découpé en quartiers, l'ancien identifiant est conservé pour l'historique.
- Une région s'ouvre à la main, préfecture par préfecture, après vérification des contours et des noms.

## 5. Règles de confiance

| Situation                                                             | Résultat                                                                   |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1 ou 2 téléphones signalent une coupure                               | Coupure à confirmer                                                        |
| 3 téléphones ou plus en 30 minutes signalent une coupure              | Coupure probable                                                           |
| 3 téléphones ou plus en 30 minutes signalent l'électricité disponible | Électricité disponible                                                     |
| Les deux seuils sont atteints                                         | Coupure probable, avec la mention « Coupure partielle »                    |
| 1 ou 2 téléphones signalent un retour                                 | La couleur ne change pas. Mention « Retour de l'électricité à confirmer ». |
| Aucun signalement depuis 2 heures                                     | Aucune information, avec le rappel du dernier état connu                   |

- Une voix par téléphone et par zone. La dernière réponse remplace la précédente.
- 3 zones différentes au maximum par téléphone et par heure.
- Un signalement tardif garde son heure réelle. Au-delà de 2 heures, il complète l'historique sans changer la carte.
- Ces règles sont des fonctions pures, testées et indépendantes de Cloudflare. Les seuils sont configurables.

## 6. Données et vie privée

- Ne jamais demander de nom, de téléphone ou d'adresse dans Ezo.
- La position GPS sert à trouver la zone sur le téléphone. Elle n'est jamais envoyée.
- L'application n'enregistre pas l'adresse IP. Elle peut servir temporairement à limiter les abus, avec souplesse, car des abonnés mobiles partagent souvent la même.
- Un code aléatoire distingue les téléphones. Il est effacé des signalements après 30 jours.
- La zone, la réponse, l'heure observée, l'heure de réception et la prise en compte du signalement sont conservées sans limite de durée pour l'analyse.
- Le public voit l'état des zones. Les signalements détaillés sont réservés aux mainteneurs.
- Une publication future utilisera uniquement des données regroupées, sans les cas trop rares.
- Les inscriptions des contributeurs ne sont jamais reliées aux signalements et n'entrent jamais dans ce dépôt.

## 7. Tableau de bord

Une page privée pour les mainteneurs :

- derniers signalements et état des zones ;
- demandes d'ouverture par région ;
- ouvrir ou verrouiller une zone ;
- masquer un signalement.

L'accès passe par Cloudflare Access si l'offre gratuite le permet sans moyen de paiement. L'API vérifie aussi cette identité.

Au début, les mainteneurs observent sans intervenir, sauf abus évident. Les limites automatiques restent actives.

## 8. Technique

| Composant | Choix                       |
| --------- | --------------------------- |
| Monorepo  | pnpm, TypeScript strict     |
| API       | Hono sur Cloudflare Workers |
| Base      | Cloudflare D1 avec Drizzle  |
| Web       | TanStack Start              |
| Contrats  | Zod et OpenAPI 3.1          |
| Tests     | Vitest                      |

```plaintext
apps/api/             API, règles de confiance, schéma et migrations
apps/web/             Carte et tableau de bord
packages/contracts/   Schémas partagés
```

### API

| Route                                  | Rôle                              |
| -------------------------------------- | --------------------------------- |
| `GET /health`                          | État du service                   |
| `GET /v1/zones`                        | Zones et statut d'ouverture       |
| `GET /v1/zones/status?since=<version>` | États modifiés depuis une version |
| `POST /v1/reports`                     | Envoyer un signalement            |
| `POST /v1/opening-requests`            | Demander l'ouverture d'une région |
| `/v1/admin/*`                          | Actions du tableau de bord        |

- Rendre l'envoi idempotent : un signalement réessayé ne compte qu'une fois.
- Séparer les signalements bruts des états calculés.
- Valider toutes les entrées et ne pas journaliser leur contenu.

### Mise à jour de la carte

1. Un signalement est enregistré et l'état de la zone est recalculé.
2. Si l'état change, la version augmente dans la même transaction.
3. La carte demande les changements toutes les 60 secondes, avec sa dernière version connue.
4. Chaque état contient son heure d'expiration. La carte l'applique sans attendre le serveur.

Le polling s'arrête quand l'onglet est caché et ralentit en cas d'erreur. L'ancienneté des données est toujours visible. Les WebSockets seront étudiés seulement si l'usage le justifie.

L'offre gratuite de Workers est limitée à environ 100 000 requêtes par jour, à revérifier avant le lancement.

### Environnements

|         | Staging                | Production                                   |
| ------- | ---------------------- | -------------------------------------------- |
| Adresse | `workers.dev`          | `ezo.aristidekarbou.me`                      |
| API     | `openvolt-api-staging` | `openvolt-api`, sous `/v1` à la même adresse |
| Base D1 | `openvolt-staging`     | `openvolt-production`                        |

- `ezo.koffiledev.com` redirige vers `ezo.aristidekarbou.me`. Son DNS n'est pas chez Cloudflare : la redirection se configure chez l'hébergeur actuel.
- Le staging utilise uniquement des données fictives.
- Tester la restauration de D1. Toute sauvegarde externe reste privée, jamais dans les artefacts GitHub.

## 9. Gouvernance et GitHub

- La communauté propose et les mainteneurs, `tiger-githubb` et `koffiledev`, décident publiquement. `tiger-githubb` tranche en cas de blocage.
- La vie privée, la licence et l'ouverture des données demandent l'accord des deux. Ces règles seront revues quand l'équipe grandira, au plus tard à 4 mainteneurs actifs.
- Code sous AGPL-3.0. Aucun droit n'est accordé sur les noms et logos OpenVolt et Ezo.
- `main` est protégée : PR, CI réussie, conversations résolues, squash merge. L'approbation obligatoire sera activée quand `koffiledev` aura accepté son invitation.
- Une PR qui change l'interface est incomplète sans captures réelles. Voir [CONTRIBUTING.md](../CONTRIBUTING.md).
- Déploiement automatique en staging depuis `main`. Déploiement manuel et approuvé en production.
- Secrets dans les environnements GitHub, jamais accessibles aux PR provenant de forks.

## 10. Réussite

Bilan 30 jours après le lancement :

- au moins 10 quartiers avec des signalements d'au moins 3 téléphones ;
- au moins 10 coupures probables repérées ;
- au moins 8 sur 10 correctes parmi celles que les mainteneurs peuvent vérifier.

Ce sont des objectifs de départ, pas des standards.

## 11. Ordre d'exécution

1. **Fondation.** Faite : monorepo, CI, licence, gouvernance.
2. **Maquette.** Carte et fiche de zone, à valider avant tout code de l'application.
3. **Zones.** Assembler et vérifier les contours.
4. **API.** Contrats, base, règles de confiance, routes et tests. Déploiement en staging.
5. **Web.** Carte, fiche, recherche, localisation, envoi différé, tableau de bord.
6. **Lancement.** Essai avec quelques proches, production, puis diffusion dans le Grand Lomé.

Avant le lancement, demander confirmation pour modifier un DNS ou ouvrir l'écriture en production.

## 12. Roadmap

1. Carte et tableau de bord
2. Notifications quand une coupure touche une zone suivie
3. Historique et statistiques par zone
4. Coupures programmées, publiées par la société d'électricité. Elle ne peut ni modifier ni masquer les signalements.
5. Risque de coupure, seulement avec plusieurs mois de données et si la méthode fait mieux qu'une moyenne simple
6. Application mobile
7. Capteurs et autres sources

Les régions s'ouvrent en parallèle, selon les demandes.

## 13. Points à fournir ou à vérifier

- Lien du formulaire des contributeurs.
- GeoJSON plus précis des mainteneurs.
- Usage du nom OpenVolt : `openvolt.org` est enregistré depuis 2022 et n'est pas utilisé par ce projet.
- Relecture d'une future version en éwé par des locuteurs. Le jour 1 est en français, avec des textes prêts à être traduits.
