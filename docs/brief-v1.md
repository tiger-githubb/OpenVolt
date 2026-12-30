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
- Mise à jour automatique.
- Lien de partage par zone, pour inviter des voisins à répondre.
- Envoi différé d'un signalement quand le réseau est coupé, si la page est déjà ouverte.
- Demande d'ouverture d'une région verrouillée.
- Page « Comment ça marche », avec les règles de confidentialité, les sources des cartes et le lien vers le formulaire des contributeurs.
- Tableau de bord privé des mainteneurs.

**Exclu** : comptes, notifications, statistiques publiques, historique détaillé, coupures programmées, prédictions, application mobile, capteurs, bot WhatsApp, open data.

Ne créer ni dossier vide, ni route factice pour les éléments exclus.

## 3. Carte

- S'ouvre sur la ville de Lomé, ou sur la dernière zone signalée depuis ce téléphone.
- Met en avant la recherche par nom et « Me localiser ». Beaucoup de quartiers sont trop petits pour être touchés du doigt sans zoomer.
- Permet d'atteindre sa zone en deux gestes par la recherche, la position ou la dernière zone.
- Affiche seulement les zones et leurs noms. Pas de routes, de commerces, ni de bâtiments.
- Laisse dézoomer vers le reste du Togo, verrouillé.
- Ne charge aucune tuile externe. Le rendu (SVG ou MapLibre) sera choisi pendant la maquette, selon le poids et la fluidité sur un téléphone d'entrée de gamme.
- Affiche les sources des contours.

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
> Coupure probable · dernière information il y a 6 min
> `Pas de courant` `Électricité disponible`

- La fiche montre l'état avant de proposer une action. Le ton est professionnel et neutre.
- Le participant décrit ce qu'il constate chez lui. Ezo en déduit s'il s'agit d'une coupure.
- Si ce téléphone a déjà signalé une absence de courant, le premier bouton devient `Toujours pas de courant`.
- Au premier signalement d'une zone, la fiche conseille de vérifier le disjoncteur et propose de partager le lien de la zone avec des voisins.
- Une phrase courte précise qu'un logement alimenté par un groupe, une batterie ou du solaire répond « Pas de courant » si le réseau public est absent.
- Une zone blanche distingue « Pas encore de participants ici » et « Pas d'information récente ».
- Une zone étendue précise que la coupure peut n'en toucher qu'une partie.
- Une zone verrouillée propose seulement « Demander l'ouverture ».

## 4. Zones

| Endroit                  | Zones                            | Au lancement | Source                                                        |
| ------------------------ | -------------------------------- | ------------ | ------------------------------------------------------------- |
| Ville de Lomé            | 69 quartiers                     | Ouvert       | OpenStreetMap, ODbL                                           |
| Reste du Grand Lomé      | 10 cantons                       | Ouvert       | [HDX](https://data.humdata.org/dataset/cod-ab-tgo), CC BY-IGO |
| Environs, jusqu'à Tsévié | Liste à valider avec la maquette | Ouvert       | HDX, CC BY-IGO                                                |
| Reste du Togo            | Préfectures                      | Verrouillé   | HDX, CC BY-IGO                                                |

- Les mainteneurs gèrent les contours. Des GeoJSON plus précis seront fournis plus tard, avec leur origine et leur licence.
- Certains cantons sont très étendus, comme Agoè-Nyivé (environ 47 km²). Les découper est la première amélioration à faire.
- Distinguer les noms présents dans les deux sources, comme Amoutivé et Aflao-Gakli. La recherche affiche aussi la commune ou la préfecture.
- Garder les données OpenStreetMap et HDX dans deux fichiers séparés, chacun avec sa licence et son attribution. L'AGPL ne couvre que le code.
- Chaque zone garde un identifiant stable. Si un canton est découpé, l'ancien identifiant est conservé pour l'historique.
- Les demandes et les ouvertures se font par préfecture, à la main, après vérification des contours et des noms.

## 5. Règles de confiance

Pour chaque zone, seule la **dernière réponse de chaque téléphone** compte, selon l'heure observée, pendant **2 heures**. On obtient deux groupes : « pas de courant » et « disponible ». Un groupe est **récent** si sa dernière réponse a moins de 30 minutes.

| Pas de courant | Disponible | Résultat                                                                                                                |
| -------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| 0              | 0          | Aucune information, avec le rappel du dernier état connu                                                                |
| 0              | 1 ou 2     | Aucune information, avec « Électricité signalée, à confirmer »                                                          |
| 0              | 3 ou plus  | Électricité disponible                                                                                                  |
| 1 ou 2         | 0 à 2      | Coupure à confirmer                                                                                                     |
| 1 ou 2         | 3 ou plus  | Coupure à confirmer si le groupe « pas de courant » est récent, sinon Électricité disponible                            |
| 3 ou plus      | 0          | Coupure probable                                                                                                        |
| 3 ou plus      | 1 ou 2     | Coupure probable, avec « Retour de l'électricité à confirmer » si la réponse « disponible » est la plus récente         |
| 3 ou plus      | 3 ou plus  | Les deux groupes sont récents : Coupure probable, partielle. Sinon : l'état du groupe qui a la réponse la plus récente. |

- Un signalement de retour ne prolonge jamais une coupure.
- Un téléphone peut signaler dans 3 zones différentes au maximum par heure.
- Le téléphone envoie l'ancienneté de l'observation, pas son heure. Le serveur calcule l'heure et refuse une ancienneté négative ou supérieure à 24 heures.
- Un signalement arrivé après plus de 2 heures complète l'historique sans changer la carte.
- Ces règles sont des fonctions pures. Chaque ligne du tableau et les scénarios suivants deviennent des tests avant le reste du code : coupure longue, retour réel, retour partiel, nouvelle coupure après un retour, réponses étalées, messages tardifs et changement d'avis.

**Limite acceptée.** Sans compte, une personne peut se faire passer pour plusieurs téléphones, par exemple avec des fenêtres privées. Les limites de débit et le masquage par les mainteneurs réduisent l'effet sans l'empêcher.

## 6. Données et vie privée

- Ne jamais demander de nom, de téléphone ou d'adresse dans Ezo.
- La position GPS sert à trouver la zone sur le téléphone. Elle n'est jamais envoyée. La zone, elle, est transmise.
- Ezo n'enregistre pas l'adresse IP. Les journaux de requêtes de Cloudflare sont désactivés pour ne pas la conserver. Cloudflare la traite tout de même pour acheminer les requêtes, et la page de confidentialité le dit.
- Un code aléatoire distingue les téléphones. C'est un pseudonyme, pas un anonymat. Il est effacé des signalements après 30 jours, avec toute clé qui permettrait de les relier.
- La zone, la réponse, l'heure observée, l'heure de réception et la prise en compte du signalement sont conservées sans limite de durée, à des fins statistiques.
- Le public voit l'état des zones, dès le premier signalement. Les signalements détaillés sont réservés aux mainteneurs.
- Une publication future utilisera uniquement des données regroupées, sans les cas trop rares.
- Les sauvegardes contenant le code sont supprimées après 30 jours au plus.
- Les inscriptions des contributeurs ne sont jamais reliées aux signalements et n'entrent jamais dans ce dépôt.

### Loi togolaise

La [loi 2019-014](https://www.afapdp.org/wp-content/uploads/2020/02/TOGO-JOS_29_10_2019-64E-ANNEE-N%C2%B026-TER.pdf) prévoit, sauf exceptions, une déclaration et un récépissé avant de traiter des données personnelles (art. 6). Le consentement (art. 14) ne remplace pas cette formalité. Elle encadre aussi l'envoi de données à l'étranger (art. 28), où D1 les stocke.

`tiger-githubb` contacte l'autorité pour le formulaire des contributeurs et pour Ezo. La démarche avance en parallèle du développement et doit être réglée avant d'accepter de vrais signalements.

## 7. Tableau de bord

Une page privée et simple pour les mainteneurs :

- derniers signalements et état des zones ;
- demandes d'ouverture par préfecture ;
- ouvrir ou verrouiller une zone ;
- masquer un signalement ;
- suspendre tous les signalements en cas d'urgence.

La connexion passe par GitHub, avec une liste de comptes autorisés. Cloudflare Access est écarté, car son inscription demande un moyen de paiement même en gratuit.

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

| Route                       | Rôle                                  |
| --------------------------- | ------------------------------------- |
| `GET /health`               | État du service                       |
| `GET /v1/zones`             | Zones et statut d'ouverture           |
| `GET /v1/zones/status`      | État de toutes les zones ouvertes     |
| `POST /v1/reports`          | Envoyer un signalement                |
| `POST /v1/opening-requests` | Demander l'ouverture d'une préfecture |
| `/v1/admin/*`               | Actions du tableau de bord            |

- Rendre l'envoi idempotent : un signalement réessayé ne compte qu'une fois.
- Valider toutes les entrées et ne pas journaliser leur contenu.

### Mise à jour de la carte

- L'état n'est pas stocké. Il est calculé à la lecture depuis les réponses des 2 dernières heures, puis gardé en cache 60 secondes. Deux signalements simultanés ne peuvent donc pas figer un état faux.
- La carte se met à jour toutes les 60 secondes si la dernière zone consultée est coupée, sinon toutes les 3 minutes. Elle s'arrête quand l'onglet est caché et ralentit en cas d'erreur.
- L'ancienneté des données est toujours visible.
- Un signalement en attente affiche « Sera envoyé quand vous rouvrirez Ezo ». Les navigateurs mobiles ne permettent pas tous un envoi en arrière-plan.

### Tenir pendant un pic

Une vidéo ou une grande coupure peut amener beaucoup de monde le même jour.

- La page et les contours sont des fichiers statiques, gratuits et illimités chez Cloudflare. Seule l'API consomme le quota.
- L'offre gratuite est limitée à [100 000 requêtes par jour](https://developers.cloudflare.com/workers/platform/limits/) pour tout le compte. Environ 5 000 personnes connectées 20 minutes, avec une requête par minute, suffisent à l'atteindre.
- Si le quota est atteint, la carte reste ouverte et indique que les données ne sont plus à jour.
- Suivre la consommation avant et après chaque vidéo.

### Environnements

|         | Staging                | Production                                   |
| ------- | ---------------------- | -------------------------------------------- |
| Adresse | `workers.dev`          | `ezo.aristidekarbou.me`                      |
| API     | `openvolt-api-staging` | `openvolt-api`, sous `/v1` à la même adresse |
| Base D1 | `openvolt-staging`     | `openvolt-production`                        |

- `ezo.koffiledev.com` redirige vers `ezo.aristidekarbou.me`. Son DNS n'est pas chez Cloudflare : la redirection se configure chez l'hébergeur actuel.
- Un seul Worker sert la page statique et l'API, si TanStack Start le permet simplement en mode statique.
- Le staging utilise uniquement des données fictives.
- Tester la restauration de D1, limitée à 7 jours en gratuit. Toute sauvegarde externe reste privée, jamais dans les artefacts GitHub.

## 9. Gouvernance et GitHub

- La communauté propose et les mainteneurs, `tiger-githubb` et `koffiledev`, décident publiquement. `tiger-githubb` tranche en cas de blocage.
- La vie privée, la licence et l'ouverture des données demandent l'accord des deux. Ces règles seront revues quand l'équipe grandira, au plus tard à 4 mainteneurs actifs.
- `koffiledev` a accès à la base, au tableau de bord et à Cloudflare avant le lancement. Une page de procédure décrit comment suspendre les signalements, restaurer la base et redéployer.
- Code sous AGPL-3.0. Aucun droit n'est accordé sur les noms et logos OpenVolt et Ezo.
- `main` est protégée : PR, CI réussie, conversations résolues, squash merge. L'approbation obligatoire sera activée quand `koffiledev` aura accepté son invitation.
- Une PR qui change l'interface est incomplète sans captures réelles. Voir [CONTRIBUTING.md](../CONTRIBUTING.md).
- Déploiement automatique en staging depuis `main`. Déploiement manuel et approuvé en production.
- Secrets dans les environnements GitHub, jamais accessibles aux PR provenant de forks.

## 10. Réussite

Bilan 30 jours après le lancement :

- au moins 10 quartiers avec des signalements d'au moins 3 téléphones ;
- au moins 10 coupures probables repérées ;
- au moins 8 sur 10 correctes parmi celles que des personnes de confiance peuvent vérifier. Elles notent aussi les coupures manquées par Ezo.

Repère : il faut environ 5 à 8 personnes actives par quartier pour que les coupures soient bien confirmées.

Ce sont des objectifs de départ, pas des standards.

## 11. Ordre d'exécution

1. **Fondation.** Faite : monorepo, CI, licence, gouvernance.
2. **Maquette.** Carte et fiche de zone, à valider avant tout code de l'application.
3. **Zones.** Assembler et vérifier les contours.
4. **API.** Contrats, base, règles de confiance, routes et tests. Déploiement en staging.
5. **Web.** Carte, fiche, recherche, localisation, partage, envoi différé, tableau de bord.
6. **Lancement.** Démarche légale réglée, accès de Koffi vérifié, essai avec quelques proches, production, puis vidéos.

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
- Liste des zones ouvertes autour du Grand Lomé.
- Existence d'un signalement de coupure dans les applications de la société d'électricité.
- Usage du nom OpenVolt : `openvolt.org` est enregistré depuis 2022 et n'est pas utilisé par ce projet.
- Relecture d'une future version en éwé par des locuteurs. Le jour 1 est en français, avec des textes prêts à être traduits.
