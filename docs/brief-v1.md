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

- Choix de sa zone à la première visite, puis carte en direct.
- Fiche de zone, avec signalement en un geste.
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

- S'ouvre sur **Ma zone**, repérée par un marqueur.
- Un bouton sur la carte trouve sa zone avec la position du téléphone, à tout moment.
- Permet d'atteindre une autre zone en deux gestes, par la recherche ou la position. Beaucoup de quartiers sont trop petits pour être touchés du doigt sans zoomer.
- Affiche seulement les zones et leurs noms. Pas de routes, de commerces, ni de bâtiments.
- Laisse dézoomer vers le reste du Togo, verrouillé.
- Est dessinée en SVG, sans aucune tuile externe. Sa fluidité est mesurée sur un téléphone d'entrée de gamme avant le lancement.
- Affiche les sources des contours.

### Première visite

1. Ezo demande d'abord « Définissez votre zone ». La recherche, la position et la carte permettent de la choisir.
2. La personne confirme avec « C'est ma zone ».
3. Elle voit alors l'état de sa zone et peut répondre.

- La carte montre l'état des zones dès l'arrivée, avant ce choix.
- Un lien partagé propose directement la zone du lien. La personne confirme, ou en choisit une autre.
- Une personne qui vit hors des zones ouvertes choisit sa préfecture. Son onglet **Ma zone** affiche alors « Pas encore ouvert » et « Demander l'ouverture ». Elle peut consulter le reste de la carte sans faire de demande.
- Un lien partagé place la zone après un `#`. Cette partie de l'adresse n'est pas envoyée au serveur.
- **Ma zone** est retenue sur le téléphone et peut être changée à tout moment.

### Navigation

- **Ma zone** : l'état de sa zone, la question et le partage.
- **En ce moment** : les coupures probables, puis les coupures à confirmer, de la plus récente à la plus ancienne.

La carte reste visible dans les deux onglets. Sur ordinateur, ils sont dans un panneau à gauche. Sur téléphone, dans un panneau en bas. Le panneau se cache pour voir la carte en entier, puis se rouvre avec le bouton qui garde le nom et la couleur de la zone.

### États affichés

| Couleur               | Texte                   | Nuances, selon le nombre de téléphones |
| --------------------- | ----------------------- | -------------------------------------- |
| Vert pâle             | Électricité à confirmer | 1, 2                                   |
| Vert                  | Électricité disponible  | 3 à 5, 6 ou plus                       |
| Jaune                 | Coupure à confirmer     | 1, 2                                   |
| Orange                | Coupure probable        | 3 à 4, 5 à 9, 10 ou plus               |
| Blanc                 | On ne sait pas          |                                        |
| Gris, avec un cadenas | Pas encore ouvert       |                                        |

Le nombre et l'ancienneté affichés viennent toujours du groupe qui donne son état à la zone (voir la partie 5). S'il existe des réponses contraires, la fiche les indique à part, avec leur propre ancienneté. Une nuance montre combien de personnes ont répondu, pas la gravité.

La couleur n'est jamais le seul moyen de comprendre un état.

### Fiche d'une zone

> **Bè-Kpota**
> Coupure probable
> 4 réponses, il y a 6 min
> Avez-vous du courant ?
> `Oui` `Non`

- La fiche montre l'état avant de proposer une action. Le ton est professionnel et neutre.
- Le participant décrit ce qu'il constate chez lui. Ezo en déduit s'il s'agit d'une coupure.
- Si ce téléphone a déjà signalé une absence de courant, les boutons deviennent `C'est revenu` et `Toujours pas`.
- Après une réponse, la fiche la confirme et permet de la corriger. Une correction ajoute un signalement et marque le précédent comme remplacé.
- La fiche d'une autre zone rappelle de répondre seulement pour un endroit où l'on constate soi-même la situation.
- À la première absence de courant signalée dans une zone, la fiche conseille de vérifier le disjoncteur et propose de partager le lien de la zone avec des voisins.
- Une phrase courte rappelle de ne pas compter un groupe, une batterie ou du solaire : seul le réseau public compte.
- Sans réponse récente, une zone affiche « On ne sait pas » et rappelle la dernière réponse, par exemple « Pas de courant, il y a 5 h ».
- L'équipe peut noter qu'il y a du courant dans une zone, par exemple au lancement. Sans réponse récente, la zone affiche alors « Électricité à confirmer » et « Selon l'équipe Ezo », avec l'ancienneté. Cette note n'est jamais comptée comme une réponse d'habitant. Elle dure 7 jours et s'efface dès qu'une absence de courant est signalée après elle.
- Une zone étendue précise que la coupure peut n'en toucher qu'une partie.
- Une zone verrouillée propose seulement « Demander l'ouverture ».

## 4. Zones

| Endroit                  | Zones                   | Au lancement | Source                                                                                 |
| ------------------------ | ----------------------- | ------------ | -------------------------------------------------------------------------------------- |
| Ville de Lomé            | 69 quartiers            | Ouvert       | OpenStreetMap, ODbL                                                                    |
| Reste du Grand Lomé      | 21 quartiers et cantons | Ouvert       | [HDX](https://data.humdata.org/dataset/cod-ab-tgo), CC BY-IGO, et découpage provisoire |
| Environs, jusqu'à Tsévié | 17 quartiers et cantons | Ouvert       | HDX, CC BY-IGO, et découpage provisoire                                                |
| Reste du Togo            | Préfectures             | Verrouillé   | HDX, CC BY-IGO                                                                         |

- Les mainteneurs gèrent les contours. Des GeoJSON plus précis seront fournis plus tard, avec leur origine et leur licence.
- Les grands cantons, comme Agoè-Nyivé, sont découpés à partir des quartiers connus d'OpenStreetMap. Leurs limites sont provisoires : elles s'affichent en pointillés et sont à corriger avec les habitants.
- Distinguer les noms présents dans les deux sources, comme Amoutivé. La recherche affiche aussi la commune ou la préfecture.
- Garder les données OpenStreetMap et HDX dans deux fichiers séparés, chacun avec sa licence et son attribution. Le découpage provisoire, qui combine les deux, a son propre fichier et les deux attributions. Sa licence est à vérifier avant publication. L'AGPL ne couvre que le code.
- Chaque zone garde un identifiant stable. Si un canton est découpé, l'ancien identifiant est conservé pour l'historique.
- Les demandes d'ouverture se font par préfecture. Pour ouvrir une préfecture, une PR ajoute d'abord ses zones, après vérification des contours et des noms. Un mainteneur les ouvre ensuite depuis le tableau de bord.
- Le dépôt fait foi pour la liste des zones, la base pour leur statut ouvert ou verrouillé. Une nouvelle zone est verrouillée par défaut.

## 5. Règles de confiance

Pour chaque zone, seule la **dernière réponse de chaque téléphone** compte, selon l'heure observée, pendant **2 heures** incluses. On obtient deux groupes : « pas de courant » et « disponible ». Un groupe est **récent** si sa dernière réponse a moins de 30 minutes. À heure observée égale, la réponse reçue en dernier compte pour un téléphone, et l'absence de courant l'emporte entre deux groupes.

| Pas de courant | Disponible | Résultat                                                                                                                |
| -------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------- |
| 0              | 0          | Aucune information (« On ne sait pas »), avec le rappel de la dernière réponse, ou le courant noté par l'équipe         |
| 0              | 1 ou 2     | Électricité à confirmer                                                                                                 |
| 0              | 3 ou plus  | Électricité disponible                                                                                                  |
| 1 ou 2         | 0 à 2      | Coupure à confirmer                                                                                                     |
| 1 ou 2         | 3 ou plus  | Coupure à confirmer si le groupe « pas de courant » est récent, sinon Électricité disponible                            |
| 3 ou plus      | 0          | Coupure probable                                                                                                        |
| 3 ou plus      | 1 ou 2     | Coupure probable, avec « Retour de l'électricité à confirmer » si la réponse « disponible » est la plus récente         |
| 3 ou plus      | 3 ou plus  | Les deux groupes sont récents : Coupure probable, partielle. Sinon : l'état du groupe qui a la réponse la plus récente. |

- Un signalement de retour ne prolonge jamais une coupure et ne la rajeunit pas à l'affichage.
- Une coupure est dite partielle seulement quand les deux groupes ont au moins 3 réponses et sont récents.
- Un téléphone peut signaler dans 3 zones différentes au maximum par heure.
- Le téléphone envoie l'ancienneté de l'observation, pas son heure. Le serveur calcule l'heure et refuse une ancienneté négative ou supérieure à 24 heures.
- Un signalement arrivé après plus de 2 heures complète l'historique sans changer la carte.
- Ces règles sont des fonctions pures. Chaque ligne du tableau et les scénarios suivants deviennent des tests avant le reste du code : coupure longue, retour réel, retour partiel, nouvelle coupure après un retour, réponses étalées, messages tardifs et changement d'avis.

**Limite acceptée.** Sans compte, une personne peut se faire passer pour plusieurs téléphones, par exemple avec des fenêtres privées. Une limite d'envois courte par adresse IP, sans enregistrement par Ezo, et le masquage par les mainteneurs réduisent l'effet sans l'empêcher.

## 6. Données et vie privée

- Ne jamais demander de nom, de téléphone ou d'adresse dans Ezo.
- La position GPS sert à trouver la zone sur le téléphone. Elle n'est jamais envoyée.
- Le choix de **Ma zone** reste sur le téléphone. Ezo reçoit une zone seulement avec un signalement, et une préfecture seulement avec une demande d'ouverture.
- Ezo n'enregistre pas l'adresse IP. Les journaux de requêtes de Cloudflare sont désactivés pour ne pas la conserver. Cloudflare la traite tout de même pour acheminer les requêtes, et la page de confidentialité le dit.
- Un code aléatoire distingue les téléphones. C'est un pseudonyme, pas un anonymat. **Il n'est récupérable nulle part au-delà de 30 jours.** Pour tenir cette durée, une tâche quotidienne l'efface de la base après 21 jours, avec l'identifiant d'envoi. La base garde ensuite 7 jours de retour en arrière.
- La zone, la réponse, l'heure observée, l'heure de réception et la prise en compte du signalement sont conservées sans limite de durée, à des fins statistiques. Au moment de l'effacement, l'heure observée est arrondie à 5 minutes et l'heure de réception à l'heure, pour ne pas relier des signalements envoyés ensemble.
- Le public voit l'état des zones dès le premier signalement, avec le nombre de réponses et l'ancienneté de la dernière. Les signalements détaillés sont réservés aux mainteneurs.
- Une publication future utilisera uniquement des données regroupées, sans les cas trop rares.
- Les sauvegardes externes ne contiennent ni code ni identifiant d'envoi. Après une restauration, l'effacement est relancé avant de rouvrir les signalements.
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

| Composant | Choix                                       |
| --------- | ------------------------------------------- |
| Monorepo  | pnpm, TypeScript strict                     |
| API       | Hono sur Cloudflare Workers                 |
| Base      | Cloudflare D1 avec Drizzle                  |
| Web       | TanStack Start, en mode statique            |
| Interface | shadcn/ui et Tailwind CSS                   |
| Contrats  | Zod et OpenAPI 3.1                          |
| Tests     | Vitest, et Playwright pour les parcours web |

```plaintext
apps/api/        API, schéma de la base et migrations
apps/web/        Carte et tableau de bord
packages/core/   Règles de confiance, schémas partagés et liste des zones
packages/ui/     Design system
```

Les raisons sont dans la [décision 0003](adr/0003-monorepo-et-design-system.md). Voir aussi les [standards de code](standards-de-code.md) et le [design system](design-system.md).

### API

| Route                       | Rôle                                  |
| --------------------------- | ------------------------------------- |
| `GET /health`               | État du service                       |
| `GET /v1/zones`             | Zones et statut d'ouverture           |
| `GET /v1/zones/status`      | État de toutes les zones ouvertes     |
| `GET /v1/openapi.json`      | Description de l'API, en OpenAPI 3.1  |
| `POST /v1/reports`          | Envoyer un signalement                |
| `POST /v1/opening-requests` | Demander l'ouverture d'une préfecture |
| `/v1/admin/*`               | Actions du tableau de bord            |

- Rendre l'envoi idempotent : un signalement réessayé ne compte qu'une fois.
- Valider toutes les entrées et ne pas journaliser leur contenu.

### Mise à jour de la carte

- L'état n'est pas stocké. Il est calculé à la lecture depuis les réponses des 2 dernières heures, puis gardé en cache 60 secondes. Deux signalements simultanés ne peuvent donc pas figer un état faux.
- La carte se met à jour toutes les 60 secondes si Ma zone ou la zone ouverte est coupée, sinon toutes les 3 minutes. Elle s'arrête quand l'onglet est caché et ralentit en cas d'erreur.
- Le téléphone ignore un état calculé avant celui qu'il affiche déjà. Une réponse ne peut donc pas disparaître à cause du cache.
- L'ancienneté des données est toujours visible.
- Un signalement en attente affiche « Sera envoyé quand vous rouvrirez Ezo ». Les navigateurs mobiles ne permettent pas tous un envoi en arrière-plan.

### Tenir pendant un pic

Une vidéo ou une grande coupure peut amener beaucoup de monde le même jour.

- La page et les contours sont des fichiers statiques, gratuits et illimités chez Cloudflare. Seule l'API consomme le quota.
- L'offre gratuite est limitée à [100 000 requêtes par jour](https://developers.cloudflare.com/workers/platform/limits/) pour tout le compte. Environ 5 000 personnes connectées 20 minutes, avec une requête par minute, suffisent à l'atteindre.
- La lecture des signalements consomme aussi le quota de la base. Le cache la limite, mais il est propre à chaque centre Cloudflare.
- Si le quota est atteint, la carte reste ouverte et indique que les données ne sont plus à jour.
- Suivre la consommation avant et après chaque vidéo.

### Environnements

|         | Staging            | Production              |
| ------- | ------------------ | ----------------------- |
| Adresse | `workers.dev`      | `ezo.aristidekarbou.me` |
| Worker  | `ezo-staging`      | `ezo`                   |
| Base D1 | `openvolt-staging` | `openvolt-production`   |

- `ezo.koffiledev.com` redirige vers `ezo.aristidekarbou.me`. Son DNS n'est pas chez Cloudflare : la redirection se configure chez l'hébergeur actuel.
- Un seul Worker sert la page statique et l'API, sous `/v1`, à la même adresse.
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
2. **Maquette.** Faite. Elle est conservée sur la branche [`prototype/carte-ezo`](https://github.com/tiger-githubb/OpenVolt/tree/prototype/carte-ezo).
3. **Spec et tâches.** Une issue décrit la V1, puis des tâches courtes la découpent. Chacune livre un petit parcours complet, de la base à l'écran.
4. **Développement.** Une tâche, une PR, avec ses tests et ses captures. Déploiement en staging depuis `main`.
5. **Lancement.** Démarche légale réglée, accès de Koffi vérifié, essai avec quelques proches, production, puis vidéos.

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
- Vérification sur le terrain du découpage provisoire et des noms, en particulier la zone « Amoutivé (périphérie) ».
- Existence d'un signalement de coupure dans les applications de la société d'électricité.
- Usage du nom OpenVolt : `openvolt.org` est enregistré depuis 2022 et n'est pas utilisé par ce projet.
- Relecture d'une future version en éwé par des locuteurs. Le jour 1 est en français, avec des textes prêts à être traduits.
