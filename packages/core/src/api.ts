import * as z from "zod/mini";

import { ANSWERS, ZONE_STATES } from "./confidence";
import { zoneSchema } from "./zones";

/** Échanges avec l'API. Les heures sont écrites en UTC, au format ISO 8601. */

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
  /** Peut dater d'une minute, à cause du cache. */
  calculatedAt: z.iso.datetime(),
  /** L'heure du serveur à l'envoi, seule référence pour les anciennetés. */
  sentAt: z.iso.datetime(),
  areReportsSuspended: z.boolean(),
  /** Seulement les zones ouvertes. */
  zones: z.array(zoneStatusSchema),
});

export type ZoneStatusList = z.infer<typeof zoneStatusListSchema>;

export const reportSubmissionSchema = z.object({
  /** Choisi par le téléphone. Répété à chaque nouvel essai du même envoi. */
  submissionId: z.uuid(),
  zoneId: z.string().check(z.maxLength(20)),
  answer: z.enum(ANSWERS),
  /** Temps écoulé depuis l'observation. Le téléphone n'envoie pas son heure. */
  ageSeconds: z.int(),
  /** Pseudonyme aléatoire de ce téléphone. */
  phoneCode: z.uuid(),
  /** L'envoi que celui-ci corrige. */
  replacesSubmissionId: z.optional(z.uuid()),
});

export type ReportSubmission = z.infer<typeof reportSubmissionSchema>;

export const reportReceiptSchema = z.object({
  calculatedAt: z.iso.datetime(),
  /** Le nouvel état de la zone, calculé sans cache. */
  zone: zoneStatusSchema,
});

export type ReportReceipt = z.infer<typeof reportReceiptSchema>;

/** Les raisons de refuser un signalement. */
export const REPORT_REFUSALS = [
  "invalid_request",
  "unknown_zone",
  "invalid_age",
  "reports_suspended",
  "zone_locked",
  "invalid_replacement",
  "zone_limit_reached",
] as const;

export type ReportRefusal = (typeof REPORT_REFUSALS)[number];

export const reportRefusalSchema = z.object({
  error: z.object({ code: z.enum(REPORT_REFUSALS), message: z.string() }),
});

export const openingRequestSchema = z.object({
  prefectureId: z.string().check(z.maxLength(20)),
  /** Pseudonyme aléatoire de ce téléphone. */
  phoneCode: z.uuid(),
});

export type OpeningRequest = z.infer<typeof openingRequestSchema>;

/** Ne dit pas si ce téléphone avait déjà fait la demande. */
export const openingReceiptSchema = z.object({ prefectureId: z.string() });

export type OpeningReceipt = z.infer<typeof openingReceiptSchema>;

/** Les raisons de refuser une demande d'ouverture. */
export const OPENING_REFUSALS = [
  "invalid_request",
  "unknown_prefecture",
  "prefecture_open",
] as const;

export type OpeningRefusal = (typeof OPENING_REFUSALS)[number];

export const openingRefusalSchema = z.object({
  error: z.object({ code: z.enum(OPENING_REFUSALS), message: z.string() }),
});
