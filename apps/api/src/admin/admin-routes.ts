import { Hono } from "hono";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";
import { calculateZoneStatuses, stampSending } from "../zone-statuses";
import { listDetailedReports } from "./detailed-reports";
import { forbidStorage, requireMaintainer } from "./session";

const pageSchema = z.object({
  before: z.optional(
    z.pipe(
      z.string().check(z.regex(/^\d{1,15}$/)),
      z.transform((text) => Number(text)),
    ),
  ),
});

export const adminRoutes = new Hono<{ Bindings: Bindings }>();

// Avant toute route : une adresse ajoutée plus tard est protégée d'office.
adminRoutes.use(forbidStorage, requireMaintainer);

adminRoutes.get("/reports", async (c) => {
  const query = pageSchema.safeParse(c.req.query());
  if (!query.success) {
    return c.json(
      { error: { code: "invalid_request", message: "Requête invalide" } },
      400,
    );
  }
  return c.json(await listDetailedReports(c.env.DB, query.data.before));
});

/** Sans le cache public, pour voir aussitôt l'effet d'une action. */
adminRoutes.get("/zones/status", async (c) =>
  c.json(stampSending(await calculateZoneStatuses(c.env.DB, new Date()))),
);
