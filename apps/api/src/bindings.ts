export type Bindings = {
  DB: D1Database;
  // Fourni au déploiement. Absent en local.
  VERSION?: string;
};
