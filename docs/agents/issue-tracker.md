# Suivi du travail : GitHub

Les specs et les tâches de ce dépôt sont des issues GitHub, gérées avec `gh` (2.94 ou plus récent). Le dépôt est déduit de `git remote -v`. Depuis un fork, vérifier la cible avec `gh repo view --json nameWithOwner` avant de créer une issue.

## Opérations

- **Créer** : `gh issue create --title "..." --body-file ...`
- **Lire** : `gh issue view <n> --json number,title,body,labels,comments`
- **Lister** : `gh issue list --state open --json number,title,labels`, avec `--label` si besoin
- **Commenter** : `gh issue comment <n> --body "..."`
- **Labels** : `gh issue edit <n> --add-label "..."` ou `--remove-label "..."`
- **Fermer** : commenter la raison, puis `gh issue close <n>`

GitHub partage une seule numérotation entre issues et PR. Pour un `#42` ambigu, essayer `gh pr view 42`, puis `gh issue view 42`.

## Specs et tâches

- Une **spec** est une issue parente. Elle décrit le résultat attendu. `ready-for-agent` y signifie que son contenu est complet : on développe ses tâches, dans l'ordre de leurs dépendances.
- Une **tâche** est une sous-issue de sa spec : `gh issue create --parent <spec>`.
- Une **dépendance** utilise le lien natif de GitHub : `gh issue create --blocked-by <n>` ou `gh issue edit <n> --add-blocked-by <m>`.
- Une tâche peut démarrer quand toutes ses dépendances sont fermées : `gh api repos/{owner}/{repo}/issues/<n> --jq .issue_dependencies_summary.blocked_by` renvoie `0`.
- Pour prendre une tâche, avant toute autre modification : un mainteneur s'assigne l'issue avec `gh issue edit <n> --add-assignee @me`. Un contributeur externe la demande en commentaire et attend d'être assigné.

« Publier dans le suivi » veut dire créer une issue GitHub. « Récupérer la tâche » veut dire lire l'issue et ses commentaires.

## Pull Requests

**Les PR servent de demandes : non.** Les demandes arrivent par les issues. Une PR externe est relue comme une PR, sans passer par les labels d'état.
