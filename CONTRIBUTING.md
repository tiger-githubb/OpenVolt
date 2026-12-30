# Contribuer à OpenVolt

Les contributions au code, à la documentation et à la connaissance du terrain sont les bienvenues.

## Installer le projet

Il faut Git, Node.js 24 et pnpm 12. Aucun compte Cloudflare n'est nécessaire en local.

```bash
git clone https://github.com/VOTRE_COMPTE/OpenVolt.git
cd OpenVolt
pnpm install
pnpm dev
```

Si votre version de pnpm refuse de s'installer ou de changer de version, remplacez `pnpm` par `npx pnpm@12`.

Ouvrez <http://localhost:8787> : la première page d'Ezo s'affiche et se met à jour quand vous modifiez le code. L'API répond à la même adresse : <http://localhost:8787/health> renvoie `"status":"ok"`.

`pnpm dev` lance deux serveurs : le site sur le port 8787, qui relaie `/health` et `/v1` vers l'API sur le port 8788. En ligne, un seul Worker sert les deux.

### Charger des données fictives

```bash
pnpm seed
```

Cette commande remplace les signalements de votre base locale par des réponses fictives, qui montrent chaque état et chaque nuance. Rechargez la page, au besoin après une minute : l'API garde l'état des zones 60 secondes. Les réponses vieillissent comme de vraies, et la carte redevient blanche en un peu moins de deux heures. Relancez alors la commande.

### Modifier la base

La base locale est dans `apps/api/.wrangler`. `pnpm dev` et `pnpm seed` y appliquent les migrations. Pour changer sa structure, modifiez `apps/api/src/database/schema.ts`, puis créez la migration :

```bash
pnpm --filter @openvolt/api db:generate --name ce_qui_change
```

L'API est décrite en OpenAPI 3.1 sur <http://localhost:8787/v1/openapi.json>.

### Ouvrir le tableau de bord

Le tableau de bord des mainteneurs est sur <http://localhost:8787/tableau-de-bord>. Sans configuration, il refuse tout le monde. Pour s'y connecter sans compte OAuth, un GitHub simulé tourne sur votre ordinateur :

1. Copiez `apps/api/.dev.vars.example` en `apps/api/.dev.vars`.
2. Donnez à `SESSION_SECRET` la valeur affichée par `node -p "crypto.randomBytes(32).toString('base64url')"`.
3. Lancez `pnpm dev:github` dans un second terminal, puis relancez `pnpm dev`.

La page « GitHub simulé » propose un mainteneur fictif et une personne non autorisée. En ligne, l'API ignore ce GitHub simulé. Safari refuse les cookies de session en local : utilisez Chrome ou Firefox.

## Lancer les tests de parcours

Ils ouvrent le site compilé dans un vrai navigateur, à installer une seule fois :

```bash
pnpm --filter @openvolt/web exec playwright install --only-shell chromium
pnpm test:e2e
```

## Mettre à jour la version de test

Réservé aux mainteneurs, qui ont accès au compte Cloudflare. Avec plusieurs comptes, indiquer le bon dans la variable `CLOUDFLARE_ACCOUNT_ID`. Depuis `main` à jour :

```bash
pnpm deploy:staging
```

Cette commande compile le site avec la mention « Test, données fictives », applique les migrations, met en ligne et charge les réponses fictives. Elles s'effacent de la carte en deux heures environ : `pnpm seed:staging` les recharge et remplace toutes les réponses de la base de test.

## Mettre à jour la production

Réservé aux mainteneurs, depuis `main` à jour et avec la CI réussie :

```bash
pnpm deploy:production
```

Si l'équipe sait qu'il y a du courant dans le Grand Lomé, `pnpm note-power:production` l'indique sur la carte pendant 7 jours, avec la mention « Selon l'équipe Ezo ». Ne la lancez pas sans information récente. `pnpm note-power:staging` fait de même sur le site de test.

La production ne reçoit jamais de données fictives. Les signalements y sont ouverts depuis le 30 décembre 2026. Un mainteneur peut les suspendre depuis le tableau de bord.

## Choisir une tâche

- Une **spec** est une issue qui décrit un résultat attendu. Ses sous-issues sont les **tâches**.
- Une tâche est prête quand elle porte `ready-for-agent` ou `ready-for-human` et que ses dépendances sont fermées. Demandez-la en commentaire, un mainteneur vous l'assigne.
- Une tâche donne une PR. Elle livre un petit parcours complet et vérifiable.
- Une idée ou un bug commence par une issue. Un mainteneur la précise avant qu'elle soit développée.

Les agents d'IA sont acceptés. [AGENTS.md](AGENTS.md) leur donne les règles du projet, et vous restez responsable de ce que vous proposez.

Pour installer les skills du projet, à la version choisie par les mainteneurs :

```bash
npx skills install
```

Ils viennent de [shadcn](https://github.com/shadcn-ui/ui), [Cloudflare](https://github.com/cloudflare/skills), [Vercel](https://github.com/vercel-labs/agent-skills) et [Addy Osmani](https://github.com/addyosmani/agent-skills). La liste est dans `skills-lock.json`. Leurs fichiers ne sont pas copiés dans le dépôt.

Les skills de TanStack sont livrés avec ses paquets, à la version installée. `pnpm install` les relie dans `.agents/skills` et `.claude/skills`. La liste autorisée est dans `pnpm-workspace.yaml`.

## Proposer une modification

1. Pour un changement important, ouvrez d'abord une issue.
2. Créez un fork, puis une branche `feature/...`, `fix/...` ou `docs/...`.
3. Gardez un seul sujet par Pull Request et ajoutez les tests utiles.
4. Suivez les [standards de code](docs/standards-de-code.md) et le [design system](docs/design-system.md), puis lancez `pnpm check` et, si le site change, `pnpm test:e2e`.
5. Ouvrez une Pull Request vers `main` et remplissez le modèle.

`pnpm format` corrige la mise en forme.

Le titre de la PR devient le message du commit. Il commence par `feat:`, `fix:`, `docs:`, `refactor:`, `test:` ou `chore:`, suivi de ce qui change. Un remaniement de code existant a sa propre PR.

## Fournir des preuves

**Une PR qui modifie une interface ou un comportement visible est incomplète sans captures réelles.** Intégrez-les directement à la description :

- avant et après, lorsque c'est pertinent ;
- desktop et mobile si l'affichage responsive change ;
- chargement, erreur, succès et vide, lorsque ces états sont concernés ;
- vidéo ou GIF si une image ne suffit pas.

Pour le backend ou la documentation, fournissez une preuve adaptée : tests, requête et réponse, logs anonymisés ou mesures.

## Protéger les données

Utilisez uniquement des données fictives. Ne publiez ni secret, ni adresse, ni coordonnées précises, ni identifiant réseau. L'historique Git conserve ce qui a été supprimé.

## Licence

En contribuant, vous acceptez que votre contribution soit publiée sous [AGPL-3.0](LICENSE).
