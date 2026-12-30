# OpenVolt : brief V1

Mission : poser une fondation technique qui fonctionne réellement, puis afficher une carte des coupures alimentée par des signalements citoyens et mise à jour automatiquement.

Dépôt : <https://github.com/tiger-githubb/OpenVolt> (public, compte personnel).

## 1. Décisions prises

| Sujet                   | Décision                                                        |
| ----------------------- | --------------------------------------------------------------- |
| Backend                 | Hono sur Cloudflare Workers                                     |
| Base de données         | Cloudflare D1 avec Drizzle. Remplace la piste Convex.           |
| Première source         | Signalements citoyens. Les capteurs viendront plus tard.        |
| Mise à jour de la carte | Polling versionné en V1, WebSocket en V2 si l'usage le justifie |
| Licence du code         | AGPL-3.0                                                        |
| Mainteneurs             | `tiger-githubb` et `koffiledev`                                 |
| Mobile                  | Hors mission, choix laissé à Koffi                              |
| Budget                  | 0 $. Aucune ressource payante ni moyen de paiement sans accord. |

## 2. Décisions à valider

Les valeurs ci-dessous sont des propositions. Elles doivent être validées par les mainteneurs **avant d'accepter de vrais signalements en production**.

| Sujet                               | Proposition                                                             |
| ----------------------------------- | ----------------------------------------------------------------------- |
| Conservation des signalements bruts | 30 jours, puis suppression                                              |
| Seuil de publication d'une zone     | 3 contributions distinctes récentes. En dessous : « état inconnu ».     |
| Durée de validité d'un état         | 2 heures sans nouveau signalement, puis « état inconnu »                |
| Distinction des contributeurs       | Jeton aléatoire local, renouvelé régulièrement, sans compte ni identité |
| Liste des zones du Togo             | Source à choisir, avec une licence de réutilisation vérifiée            |
| Licence des docs                    | CC BY-SA 4.0                                                            |
| Licence des données publiées        | ODbL 1.0                                                                |

En attendant, le staging utilise uniquement des données fictives et l'écriture reste désactivée en production.

## 3. Périmètre

**Inclus**

- API : santé, signalements, zones et états des zones.
- Application web : une carte et un formulaire de signalement.
- Environnements staging et production.
- CI/CD, gouvernance GitHub et documentation de contribution.

**Reporté**

- Application mobile, ESP32 et firmware, enregistrement d'appareils, heartbeats.
- R2, H3, SDK, open data, statistiques, comptes utilisateurs.
- WebSocket et Durable Objects.
- Moteur de détection avancé et corrélation de plusieurs sources.

Ne créer ni dossier vide, ni route factice pour les éléments reportés.

## 4. Structure

```plaintext
openvolt/
├── apps/
│   ├── api/                  # Hono, schéma Drizzle et migrations D1
│   └── web/                  # TanStack Start, MapLibre (lot 3)
├── packages/
│   └── contracts/            # Schémas Zod partagés
├── docs/
│   └── adr/
├── .github/
│   ├── workflows/
│   ├── ISSUE_TEMPLATE/
│   ├── pull_request_template.md
│   └── CODEOWNERS
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
└── README.md
```

Outils : pnpm Workspaces, TypeScript strict, Zod, Vitest, OpenAPI 3.1 généré depuis les schémas.

La logique de calcul des états reste dans des fonctions pures, sans dépendance à Cloudflare. Une migration vers PostgreSQL restera possible, mais demandera d'adapter les schémas Drizzle et les migrations.

## 5. API

| Route                                  | Rôle                                                      |
| -------------------------------------- | --------------------------------------------------------- |
| `GET /health`                          | État du service et version déployée                       |
| `POST /v1/reports`                     | Signaler `outage`, `power_on` ou `restored` dans une zone |
| `GET /v1/zones`                        | Liste des zones                                           |
| `GET /v1/zones/status?since=<version>` | États modifiés depuis une version                         |

Règles :

- Valider toutes les entrées avec Zod et renvoyer des erreurs au format constant.
- Accepter une zone, jamais une adresse ou des coordonnées précises.
- Stocker séparément les signalements bruts et les états calculés.
- Rendre l'envoi idempotent : un signalement réessayé après une perte de réseau ne compte qu'une fois.
- Enregistrer l'heure d'observation et l'heure de réception.
- Limiter le débit sans conserver les IP. Rester souple : beaucoup d'abonnés mobiles peuvent partager la même IP.
- Ne jamais écrire de donnée personnelle dans les logs applicatifs.

Le calcul V1 est une règle simple et documentée, fondée sur les signalements récents et distincts. Les états possibles sont `outage`, `powered`, `mixed` et `unknown`. En cas de doute, renvoyer `unknown`.

## 6. Mise à jour de la carte

1. Un signalement est enregistré et l'état de sa zone est recalculé.
2. Si l'état publié change, le numéro de version augmente dans la même transaction.
3. La carte interroge `/v1/zones/status` toutes les 60 secondes avec sa dernière version connue.
4. L'API renvoie seulement les zones modifiées, avec `version`, `updatedAt` et `expiresAt`.
5. À `expiresAt`, la carte affiche « état inconnu » sans attendre une nouvelle réponse.

Côté interface :

- Suspendre le polling quand l'onglet est caché, puis rafraîchir au retour.
- Espacer les tentatives en cas d'erreur.
- Afficher l'ancienneté des données et signaler clairement une perte de connexion.
- Confirmer immédiatement la réception du signalement à son auteur, sans modifier l'état public avant que le seuil soit atteint.

Mesurer la consommation avant de réduire l'intervalle. L'offre gratuite de Workers est limitée à environ 100 000 requêtes par jour, une valeur à revérifier au moment du déploiement.

## 7. Cloudflare

| Ressource   | Staging                | Production            |
| ----------- | ---------------------- | --------------------- |
| Worker API  | `openvolt-api-staging` | `openvolt-api`        |
| Base D1     | `openvolt-staging`     | `openvolt-production` |
| Domaine API | URL `workers.dev`      | `api.openvolt.org`    |
| Domaine web | URL `workers.dev`      | `app.openvolt.org`    |

- Ne pas modifier les enregistrements DNS existants ni le site actuel d'`openvolt.org`.
- Ne pas toucher au projet d'inscriptions. Ses données personnelles ne doivent jamais entrer dans ce dépôt.
- Documenter et tester la restauration de D1.
- Prévoir une sauvegarde hors Cloudflare dans un emplacement **privé**. Ne jamais utiliser les artefacts GitHub Actions : le dépôt est public.
- Documenter où suivre les quotas et quoi faire lorsqu'ils sont atteints.

## 8. GitHub

**Branches**

- Renommer `master` en `main`.
- Travailler sur `feature/*`, `fix/*` et `docs/*`. Pas de branche `develop`.
- Les contributeurs externes passent par un fork et une Pull Request.

**Protection de `main`**

- PR obligatoire, une approbation, CI réussie, conversations résolues.
- Pas de push direct, de force push ni de suppression.
- Squash merge uniquement.

Activer l'approbation obligatoire après que `koffiledev` a accepté l'invitation. GitHub interdit d'approuver sa propre PR : sans deuxième mainteneur actif, tout serait bloqué.

Vérifier chaque règle après configuration. Ne pas déclarer active une règle qui ne l'est pas.

**Workflows**

| Fichier                 | Déclencheur              | Action                                                    |
| ----------------------- | ------------------------ | --------------------------------------------------------- |
| `ci.yml`                | PR et `main`             | Lint, types, tests, build, migrations sur une base locale |
| `deploy-staging.yml`    | CI réussie sur `main`    | Migrations puis déploiement staging, test de `/health`    |
| `deploy-production.yml` | Manuel, avec approbation | Migrations puis déploiement production, test de `/health` |

- Placer les secrets dans les environnements GitHub `staging` et `production`.
- Limiter le token Cloudflare aux permissions nécessaires.
- Ne pas utiliser `pull_request_target` pour exécuter du code provenant d'un fork.
- Écrire des migrations compatibles avec la version de l'API encore en ligne.

## 9. Pull Requests : preuves obligatoires

Une PR qui modifie une interface ou un comportement visible est **incomplète sans captures réelles** dans sa description :

- avant et après, lorsque c'est pertinent ;
- desktop et mobile si l'affichage responsive change ;
- chargement, erreur, succès et vide, lorsque ces états sont concernés ;
- vidéo ou GIF si une image ne suffit pas ;
- données fictives uniquement.

Pour le backend ou la documentation, fournir une preuve adaptée : tests, requête et réponse, logs anonymisés ou mesures.

Contenu de `.github/pull_request_template.md` :

```markdown
## Résumé

Que fait cette PR et pourquoi ?

## Type de changement

- [ ] Fonctionnalité
- [ ] Correction
- [ ] Interface
- [ ] API
- [ ] Base de données
- [ ] Documentation
- [ ] Refactoring

## Preuves

<!-- Interface : captures obligatoires. Autres : tests, requêtes/réponses ou mesures. -->

### Avant

### Après

### Mobile, vidéo ou GIF (si pertinent)

## Vérifications

- [ ] Lint, types, tests et build
- [ ] Vérification manuelle

## Base de données

- [ ] Aucune modification
- [ ] Migration incluse et testée

## Impact technique, sécurité et données

## Checklist

- [ ] Captures fournies si le changement est visible
- [ ] Documentation mise à jour si nécessaire
- [ ] Aucun secret ni donnée personnelle
- [ ] Aucun changement sans lien avec la PR
```

## 10. Licence et attribution

- Ajouter le texte officiel et complet de l'AGPL-3.0 dans `LICENSE`.
- Ajouter dans le README : `Copyright (C) 2026 tiger-githubb et les contributeurs d'OpenVolt`.
- Préciser dans `CONTRIBUTING.md` que les contributions sont publiées sous AGPL-3.0.
- Afficher dans l'application web un lien vers le code source de la version déployée.
- Indiquer que la licence du code n'accorde aucun droit sur le nom et le logo OpenVolt.
- Présenter OpenVolt comme un projet sans vocation commerciale, sans affirmer que la licence interdit l'usage commercial.

## 11. Ordre d'exécution

**Lot 1 : dépôt**

1. Vérifier les accès GitHub et Cloudflare. Lister ce qui manque.
2. Conserver les docs actuelles et les aligner sur ce brief : phase du projet, Hono + D1, roadmap.
3. Ajouter la licence, les guides et un ADR pour la stack.
4. Initialiser le monorepo, la CI et les templates.
5. Renommer la branche, inviter Koffi et activer les protections.

**Lot 2 : API**

1. Créer les contrats, le schéma D1 et les migrations.
2. Développer les quatre routes et leurs tests.
3. Déployer et vérifier le staging, puis la production avec l'écriture désactivée.

**Lot 3 : carte**

1. Choisir un fond de carte gratuit dont les conditions conviennent au projet.
2. Développer la carte, le formulaire et le polling.
3. Vérifier sur mobile et avec une connexion lente.
4. Déployer en staging, puis en production.

**Ouverture aux vrais signalements** : seulement après validation de la section 2.

## 12. Critères de réussite

- [ ] Un nouveau contributeur peut lancer le projet en suivant uniquement `CONTRIBUTING.md`.
- [ ] La CI passe et bloque réellement une PR en échec.
- [ ] Un push direct sur `main` est refusé.
- [ ] Une PR depuis un fork n'a accès à aucun secret.
- [ ] Staging et production utilisent des bases distinctes.
- [ ] En staging, trois signalements fictifs distincts changent la carte ouverte dans un autre navigateur en 60 secondes environ, sans rechargement.
- [ ] Un signalement isolé ne modifie pas l'état public.
- [ ] Un état expiré redevient « inconnu ».
- [ ] Une restauration de D1 a été testée en staging.

## 13. Règles de conduite

- Pas de microservices, Kubernetes, Redis, MQTT, VPS ni service payant.
- Pas de fonctionnalité non demandée.
- Exécuter réellement les installations, tests, builds et déploiements autorisés.
- Demander les accès manquants. Ne pas contourner les contrôles.
- Demander confirmation avant d'inviter une personne, de modifier le DNS ou d'ouvrir l'écriture en production.
- Terminer chaque lot par un rapport court : ce qui est vérifié, ce qui reste à faire et ce qui bloque.
