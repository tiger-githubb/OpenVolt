# OpenVolt

Projet open source qui construit **Ezo**, une carte simple des coupures d'électricité au Togo.

- **Avant de coder** : lire l'issue, puis la spec à laquelle elle est rattachée.
- **Pour le périmètre et les règles produit** : [docs/brief-v1.md](docs/brief-v1.md) fait référence. Les pages `architecture`, `roadmap`, `fonctionnement`, `sources` et `recherche` décrivent des pistes à long terme, pas la V1.
- **Avant d'écrire ou de relire du code** : [docs/standards-de-code.md](docs/standards-de-code.md).
- **Avant de toucher à l'interface** : [docs/design-system.md](docs/design-system.md).
- **Avant de travailler sur shadcn, React ou Cloudflare Workers** : utiliser le skill correspondant. S'il manque, lancer `npx skills install`.
- **Avant de travailler sur TanStack Start ou Router** : utiliser les skills `react-start` et `react-router`, livrés avec les paquets et reliés par `pnpm install`. Ils citent d'autres skills, à lire dans `node_modules/.pnpm/node_modules/@tanstack/*/skills`.
- **Quand une tâche fonctionne** : simplifier avec le skill `code-simplification`, sans changer le comportement. Pour relire une PR, `code-review-and-quality`. Les standards du dépôt priment sur les conseils des skills.
- **Avant d'ouvrir une PR** : [CONTRIBUTING.md](CONTRIBUTING.md). `pnpm check` doit passer.

## Garde-fous

- Le dépôt est public : n'y mettre que des données fictives. Les inscriptions des contributeurs restent dans leur projet séparé.
- Demander l'accord d'un mainteneur avant d'utiliser une ressource payante, de modifier un DNS ou d'ouvrir l'écriture en production.
- `main` ne reçoit que des PR.

## Suivi et vocabulaire

### Specs et tâches

Les specs et les tâches sont des issues GitHub. Voir [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Labels

Cinq labels d'état, avec leurs noms par défaut. Voir [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

### Glossaire et décisions

Un seul contexte : `GLOSSARY.md` et `docs/adr/`. Voir [docs/agents/domain.md](docs/agents/domain.md).
