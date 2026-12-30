# OpenVolt

**Quand le courant se coupe, comment savoir si la coupure touche aussi le reste du quartier ?**

OpenVolt est une initiative communautaire open source, indépendante et sans vocation commerciale. Elle construit **Ezo**, une carte très simple des coupures. En commençant au Togo, nous voulons construire une carte qui aide chacun à repérer les coupures d’électricité, à suivre leur étendue et à savoir où le courant est revenu.

> **Phase actuelle : développement de la V1.** En local, on peut déjà définir sa zone, voir l’état des zones sur la carte, lister les coupures en ce moment et répondre à « Avez-vous du courant ? ». Le site est en ligne sur [ezo.aristidekarbou.me](https://ezo.aristidekarbou.me), avec les signalements suspendus en attendant le lancement. Une [version de test](https://ezo-staging.dev-aristidekarbou.workers.dev), avec des données fictives, permet d’essayer tout le parcours. Aucun vrai signalement n’est encore collecté. Le périmètre est décrit dans le [brief V1](docs/brief-v1.md).

## Un « Waze de l’électricité »

Une personne signale une coupure. D’autres précisent si elles ont encore du courant. Au même moment, plusieurs connexions fixes disparaissent dans le secteur. Ensemble, ces observations pourraient aider à délimiter la panne.

Mais si toutes les connexions dépendent du même opérateur et que les habitants confirment avoir du courant, la piste d’une panne Internet devient plus plausible. Et quand les observations manquent, la carte doit pouvoir afficher **« aucune information »**.

## Ce que nous voulons rendre possible

- **Pour les habitants**, consulter une carte interactive, signaler une coupure, confirmer la présence de courant et annoncer un rétablissement.
- **Pour la communauté**, détecter automatiquement les incidents, suivre leur évolution et comprendre les indices qui justifient chaque estimation, son niveau de confiance et sa fraîcheur.
- **Pour les chercheurs et développeurs**, étudier un historique des incidents, consulter des statistiques publiques de disponibilité et réutiliser des données agrégées via une API.

Le projet démarre avec un budget de **0 $**. Nous privilégions les infrastructures gratuites existantes, les méthodes explicables et la simplicité. Les choix techniques sont consignés dans des [décisions d’architecture](docs/adr/0001-stack-technique.md), ouvertes à la discussion.

## Explorer le projet

| Question                                                            | Document                                                                                 |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Comment passer de quelques observations à une estimation par zone ? | [Fonctionnement conceptuel](docs/fonctionnement.md)                                      |
| Quels signaux pourraient être utiles au Togo ?                      | [Sources de données](docs/sources.md)                                                    |
| Comment savoir si une nouvelle source améliore la détection ?       | [Recherche et défis techniques](docs/recherche.md)                                       |
| Que pourrait-on collecter et publier sans exposer les habitants ?   | [Confidentialité et consentement](docs/confidentialite.md)                               |
| Comment organiser les applications et le moteur d’analyse ?         | [Pistes d’architecture](docs/architecture.md)                                            |
| Comment écrire du code et des écrans cohérents ?                    | [Standards de code](docs/standards-de-code.md) et [design system](docs/design-system.md) |
| Par quoi commencer et quelles décisions restent ouvertes ?          | [Feuille de route](docs/roadmap.md)                                                      |

Le [glossaire](GLOSSARY.md) définit les termes utilisés par le projet.

## Lancer le projet

Il faut Node.js 24 et pnpm 12.

```bash
pnpm install
pnpm dev
```

Dans un autre terminal, `pnpm seed` charge des réponses fictives pour colorer la carte.

Ezo s’ouvre ensuite sur <http://localhost:8787>. L’API répond à la même adresse, par exemple sur <http://localhost:8787/health>. Le [guide de contribution](CONTRIBUTING.md) décrit les vérifications et les Pull Requests.

## Contribuer dès maintenant

Vous connaissez le terrain, les réseaux électriques, la cartographie ou les usages mobiles au Togo ? Vous pouvez déjà aider sans écrire de code.

Ouvrez une discussion dans une issue du dépôt ou proposez une modification de la documentation par pull request. Décrivez par exemple une situation où la carte pourrait se tromper, l’indice qui permettrait de comprendre l’erreur et ce que vous aimeriez lire sur la carte.

Utilisez des exemples fictifs ou généralisés. Gardez les adresses personnelles, coordonnées précises et identifiants réseau hors des échanges publics.

Pour signaler une faille de sécurité, suivez la [politique de sécurité](SECURITY.md).

## Licence

Copyright (C) 2026 tiger-githubb et les contributeurs d’OpenVolt.

Le code est publié sous licence [AGPL-3.0](LICENSE). Si vous proposez une version modifiée en ligne, vous devez offrir son code source à ses utilisateurs, sous la même licence. La licence n’accorde aucun droit sur les noms et logos OpenVolt et Ezo.

Elle ne couvre pas les contours de la carte, qui viennent d’OpenStreetMap et de HDX. Leurs licences sont décrites dans [scripts/contours](scripts/contours/README.md).
