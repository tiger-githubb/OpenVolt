export type Bindings = {
  DB: D1Database;
  // Fourni au déploiement. Absent en local.
  VERSION?: string;

  // Connexion des mainteneurs : voir .dev.vars.example. Sans ces valeurs, le
  // site fonctionne et le tableau de bord refuse tout le monde.
  GITHUB_CLIENT_ID?: string | undefined;
  GITHUB_CLIENT_SECRET?: string | undefined;
  /** Signe les cookies. Au moins 32 caractères aléatoires. */
  SESSION_SECRET?: string | undefined;
  /** Identifiants numériques GitHub, séparés par des virgules. */
  MAINTAINER_GITHUB_IDS?: string | undefined;
  /** Ignoré en ligne : seulement pour une adresse `localhost`. */
  SIMULATED_GITHUB_ORIGIN?: string;
};
