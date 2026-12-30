# Standards de code

Ces règles servent à écrire le code et à le relire. ESLint, Prettier et TypeScript vérifient déjà la mise en forme et les types.

## Organisation

| Dossier         | Contient                                                            | Peut importer                 |
| --------------- | ------------------------------------------------------------------- | ----------------------------- |
| `packages/core` | Règles de confiance, schémas Zod, liste des zones. Fonctions pures. | Aucun autre dossier du projet |
| `packages/ui`   | Design system : couleurs, typographie, composants shadcn            | Aucun autre dossier du projet |
| `apps/api`      | Routes, base de données, authentification des mainteneurs           | `core`                        |
| `apps/web`      | Pages, carte et composants propres à Ezo                            | `core`, `ui`                  |

- `apps/web` et `apps/api` ne s'importent jamais. Ils communiquent par l'API, avec les schémas de `core`. ESLint vérifie ces frontières dès la création du premier paquet.
- Un dossier ou un paquet est créé par la première tâche qui en a besoin.
- Un paquet expose peu de fonctions, chacune utile. Le détail reste interne.
- Le code vit d'abord près de son usage. Il rejoint un paquet quand deux endroits en ont besoin.

## Langue

- Les identifiants sont en anglais. L'interface, la documentation, les commentaires et les noms de tests sont en français.
- Les textes affichés sont regroupés dans un seul module de `apps/web`, prêts à être traduits.

| Glossaire               | Code                 |
| ----------------------- | -------------------- |
| Zone, zone verrouillée  | `zone`, `locked`     |
| Ma zone                 | `homeZone`           |
| Signalement             | `report`             |
| Non, pas de courant     | `outage`             |
| Oui, j'ai du courant    | `power`              |
| Coupure à confirmer     | `outage_unconfirmed` |
| Coupure probable        | `outage_likely`      |
| Électricité à confirmer | `power_unconfirmed`  |
| Électricité disponible  | `power_available`    |
| Aucune information      | `no_information`     |
| Demande d'ouverture     | `openingRequest`     |

## Code

- Valider avec Zod tout ce qui vient de l'extérieur : requête, réponse d'API, stockage du navigateur. Le type est déduit du schéma.
- Passer l'heure courante en paramètre aux règles. Elles ne lisent ni horloge, ni base, ni réseau.
- Représenter un état par une union de types, pas par plusieurs booléens.
- Un commentaire explique une raison ou un piège que le code ne montre pas.
- Ajouter une dépendance seulement si elle évite un travail réel, et l'expliquer dans la PR.
- Les erreurs de l'API gardent le format `{ error: { code, message } }`.
- Les journaux ne contiennent jamais le contenu d'une requête, un code de téléphone ou une adresse IP.

## Tests

Un test vérifie ce qu'on observe de l'extérieur. Il reste valable si l'intérieur est réécrit.

| Où           | Ce qu'on y vérifie                                                                          |
| ------------ | ------------------------------------------------------------------------------------------- |
| Règles       | Des réponses et une heure donnent un état de zone                                           |
| API          | Une requête HTTP donne une réponse, avec une base locale                                    |
| Parcours web | Ce que la personne voit et fait, dans un vrai navigateur (Playwright), avec une API simulée |

- Écrire le test avant le code pour les règles et l'API : un comportement, un test rouge, puis le code.
- Simuler uniquement ce qui sort du projet : réseau, heure, position, GitHub.
- Dans le web, chercher les éléments par leur rôle ou leur texte visible.
- Une correction de bug commence par un test qui le reproduit.
