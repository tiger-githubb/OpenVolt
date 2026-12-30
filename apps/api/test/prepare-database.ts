import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach } from "vitest";

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM reports"),
    env.DB.prepare("DELETE FROM opening_requests"),
    env.DB.prepare("DELETE FROM settings"),
    // Aucune préfecture n'est ouverte au lancement.
    env.DB.prepare("DELETE FROM zone_statuses WHERE zone_id LIKE 'p%'"),
    env.DB.prepare("UPDATE zone_statuses SET status = 'open'"),
  ]);
});
