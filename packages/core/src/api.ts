import * as z from "zod/mini";

import { ANSWERS, ZONE_STATES } from "./confidence";
import { zoneSchema } from "./zones";

/** Réponses de l'API. Les heures sont écrites en UTC, au format ISO 8601. */

export const healthSchema = z.object({
  status: z.literal("ok"),
  version: z.string(),
});

export const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

export const zoneListSchema = z.object({
  zones: z.array(
    z.extend(zoneSchema, {
      /** « locked » : pas encore ouverte aux signalements. */
      status: z.enum(["open", "locked"]),
    }),
  ),
});

export type ZoneList = z.infer<typeof zoneListSchema>;

const answerGroupSchema = z.object({
  /** Nombre de téléphones. */
  count: z.int().check(z.nonnegative()),
  lastObservedAt: z.nullable(z.iso.datetime()),
});

export const zoneStatusSchema = z.object({
  id: z.string(),
  state: z.enum(ZONE_STATES),
  /** Nuance, de 1 à 3, selon le nombre de téléphones. */
  shade: z.nullable(z.int().check(z.minimum(1), z.maximum(3))),
  isPartial: z.boolean(),
  isReturnToConfirm: z.boolean(),
  outage: answerGroupSchema,
  power: answerGroupSchema,
  /** La dernière réponse connue, même ancienne. */
  lastReport: z.nullable(
    z.object({ answer: z.enum(ANSWERS), observedAt: z.iso.datetime() }),
  ),
});

export type ZoneStatus = z.infer<typeof zoneStatusSchema>;

export const zoneStatusListSchema = z.object({
  calculatedAt: z.iso.datetime(),
  reportsSuspended: z.boolean(),
  /** Seulement les zones ouvertes. */
  zones: z.array(zoneStatusSchema),
});

export type ZoneStatusList = z.infer<typeof zoneStatusListSchema>;
