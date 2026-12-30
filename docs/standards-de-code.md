# Standards de code

Ces règles servent à écrire le code et à le relire. Un nouveau contributeur doit pouvoir comprendre un fichier sans aide.

## Ce que les outils vérifient

`pnpm format` corrige l'indentation, les guillemets, la longueur des lignes et l'ordre des imports. VS Code le fait à l'enregistrement. `pnpm check` et la CI refusent le reste :

- types incomplets, `any`, promesse oubliée, cas non traité dans un `switch` ;
- fonction trop complexe, plus de 3 niveaux d'imbrication ou plus de 3 paramètres ;
- fichier dont le nom n'est pas en `kebab-case` ;
- import interdit entre dossiers ;
- règle des hooks React ou d'accessibilité non respectée ;
- variable, paramètre ou exception ESLint inutile.

Une règle désactivée sur une ligne demande un commentaire qui explique pourquoi. Une règle gênante partout se change dans la configuration, par une PR.

## Organisation

| Dossier         | Contient                                                            | Peut importer                 |
| --------------- | ------------------------------------------------------------------- | ----------------------------- |
| `packages/core` | Règles de confiance, schémas Zod, liste des zones. Fonctions pures. | Aucun autre dossier du projet |
| `packages/ui`   | Design system : couleurs, typographie, composants shadcn            | Aucun autre dossier du projet |
| `apps/api`      | Routes, base de données, authentification des mainteneurs           | `core`                        |
| `apps/web`      | Pages, carte et composants propres à Ezo                            | `core`, `ui`                  |

- `apps/web` et `apps/api` ne s'importent jamais. Ils communiquent par l'API, avec les schémas de `core`. ESLint vérifie ces frontières.
- Un dossier ou un paquet est créé par la première tâche qui en a besoin.
- Un paquet expose peu de fonctions, chacune utile. Le détail reste interne.
- Le code vit d'abord près de son usage. Il rejoint un paquet quand deux endroits en ont besoin.

## Langue

- Les identifiants sont en anglais. L'interface, la documentation, les commentaires et les noms de tests sont en français.
- Les textes affichés sont regroupés dans un seul module, `apps/web/src/texts.ts`, prêts à être traduits. Pour ne pas alourdir la page des habitants, deux pages ont leurs textes à part : le tableau de bord (`apps/web/src/dashboard/dashboard-texts.ts`) et « Comment ça marche » (`apps/web/src/how-it-works/how-it-works-texts.ts`).

| Glossaire               | Code                 |
| ----------------------- | -------------------- |
| Zone, zone verrouillée  | `zone`, `locked`     |
| Zone étendue            | `isExtended`         |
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

## Lisibilité

- **Noms** : un nom dit ce que contient ou fait la chose, en mots entiers : `minutesSinceLastReport`, pas `mins`. Une fonction commence par un verbe. Un booléen se lit comme une question : `isRecent`, `hasHomeZone`. Un même concept garde un seul nom.
- **Fonctions** : une fonction fait une chose. Traiter d'abord les cas particuliers avec un retour rapide, puis le cas normal. Extraire une fonction quand son nom apporte une idée, pas pour raccourcir.
- **Paramètres** : trois au maximum. Au-delà, ou pour un booléen, passer un objet nommé.
- **Données** : créer une nouvelle valeur plutôt que modifier celle qu'on a reçue.
- **Simplicité** : écrire ce que la tâche demande. Mettre en commun à partir du troisième usage réel dans un même paquet.
- **Constantes** : nommer un seuil ou une durée avec son unité, comme `REPORT_LIFETIME_MINUTES`.
- **Fichiers** : un sujet par fichier, l'essentiel en haut. Autour de 300 lignes, se demander s'il faut le découper.
- **Nettoyage** : supprimer le code mort ou commenté. Git garde l'historique.
- **Exports** : nommés. L'export par défaut est réservé aux outils qui l'exigent.

## Code

- Valider avec Zod tout ce qui vient de l'extérieur : requête, réponse d'API, stockage du navigateur. Le type est déduit du schéma.
- Passer l'heure courante en paramètre aux règles. Elles ne lisent ni horloge, ni base, ni réseau.
- Préférer une vérification à une conversion forcée (`as`) ou à `!`.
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
- Dans le web, chercher les éléments par leur rôle ou leur texte visible. Seule exception : le tracé d'une zone sur la carte, qui n'a ni rôle ni texte, se trouve par son attribut `data-zone-id`.
- Une correction de bug commence par un test qui le reproduit.
