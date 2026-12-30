import {
  suspensionChangeSchema,
  visibilityChangeSchema,
} from "@openvolt/core/admin";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";
import { calculateZoneStatuses, stampSending } from "../zone-statuses";
import { listDetailedReports } from "./detailed-reports";
import { changeSuspension, changeVisibility } from "./moderation";
import { forbidStorage, requireMaintainer, requireSameSite } from "./session";

const LONGEST_ACTION_BYTES = 1024;

const reportIdSchema = z.pipe(
  z.string().check(z.regex(/^\d{1,15}$/)),
  z.transform((text) => Number(text)),
);

const pageSchema = z.object({ before: z.optional(reportIdSchema) });

export const ACTION_REFUSALS = {
  invalid_request: { httpStatus: 400, message: "Requête invalide" },
  unknown_report: { httpStatus: 404, message: "Signalement inconnu" },
} as const;

function refuse(c: Context, code: keyof typeof ACTION_REFUSALS) {
  const { httpStatus, message } = ACTION_REFUSALS[code];
  return c.json({ error: { code, message } }, httpStatus);
}

const limitBody = bodyLimit({
  maxSize: LONGEST_ACTION_BYTES,
  onError: (c) => refuse(c, "invalid_request"),
});

const readBody = (c: Context): Promise<unknown> =>
  c.req.json().catch(() => undefined);

export const adminRoutes = new Hono<{ Bindings: Bindings }>();

// Avant toute route : une adresse ajoutée plus tard est protégée d'office.
adminRoutes.use(forbidStorage, requireMaintainer);

adminRoutes.get("/reports", async (c) => {
  const query = pageSchema.safeParse(c.req.query());
  if (!query.success) {
    return refuse(c, "invalid_request");
  }
  return c.json(await listDetailedReports(c.env.DB, query.data.before));
});

/** Sans le cache public, pour voir aussitôt l'effet d'une action. */
const sendFreshStatuses = async (c: Context<{ Bindings: Bindings }>) =>
  c.json(stampSending(await calculateZoneStatuses(c.env.DB, new Date())));

adminRoutes.get("/zones/status", sendFreshStatuses);

adminRoutes.put(
  "/reports/:id/visibility",
  requireSameSite,
  limitBody,
  async (c) => {
    const id = reportIdSchema.safeParse(c.req.param("id"));
    const change = visibilityChangeSchema.safeParse(await readBody(c));
    if (!id.success || !change.success) {
      return refuse(c, "invalid_request");
    }
    const { isHidden } = change.data;
    const isKnown = await changeVisibility(
      c.env.DB,
      { id: id.data, isHidden },
      new Date(),
    );
    return isKnown ? sendFreshStatuses(c) : refuse(c, "unknown_report");
  },
);

adminRoutes.put("/suspension", requireSameSite, limitBody, async (c) => {
  const change = suspensionChangeSchema.safeParse(await readBody(c));
  if (!change.success) {
    return refuse(c, "invalid_request");
  }
  await changeSuspension(c.env.DB, change.data.areReportsSuspended);
  return sendFreshStatuses(c);
});
