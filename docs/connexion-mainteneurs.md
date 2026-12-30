# Connexion des mainteneurs

Le tableau de bord est à l'adresse `/tableau-de-bord`. La connexion passe par une application OAuth de GitHub. Pour l'essayer en local sans en créer une, voir [CONTRIBUTING.md](../CONTRIBUTING.md#ouvrir-le-tableau-de-bord).

## Configurer un site en ligne

Un mainteneur crée une application OAuth **par site**, dans les réglages développeur de GitHub :

- adresse de retour : `https://ADRESSE_DU_SITE/v1/auth/github/callback` ;
- aucun droit à demander : Ezo lit seulement l'identifiant public.

Il enregistre ensuite quatre secrets, une fois pour `staging` et une fois pour `production`, avec `wrangler secret put NOM --env staging` depuis `apps/api` :

| Secret                  | Contenu                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `GITHUB_CLIENT_ID`      | L'identifiant de l'application OAuth                                                               |
| `GITHUB_CLIENT_SECRET`  | Son secret                                                                                         |
| `SESSION_SECRET`        | Au moins 32 caractères aléatoires, différents pour chaque site                                     |
| `MAINTAINER_GITHUB_IDS` | Les identifiants numériques autorisés, séparés par des virgules. Vide ou absent, personne n'entre. |

L'identifiant numérique d'un compte est le champ `id` de `https://api.github.com/users/NOM`. Il ne change pas quand le compte est renommé.

Ne jamais mettre `SIMULATED_GITHUB_ORIGIN` en ligne. L'API l'ignore de toute façon hors de `localhost`.

## Retirer un accès

- **Une personne** : enlever son identifiant de `MAINTAINER_GITHUB_IDS`. La liste est relue à chaque appel : l'accès est coupé dès que la nouvelle valeur est en ligne.
- **Un appareil perdu ou un cookie volé** : changer `SESSION_SECRET`. Toutes les sessions se ferment. Se déconnecter efface le cookie du navigateur, mais n'annule pas une copie déjà volée, valable 7 jours au plus.
