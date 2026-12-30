import * as z from "zod/mini";

import { ANSWERS } from "./confidence";

/**
 * Échanges réservés aux mainteneurs. Ils restent à part : le site des habitants
 * n'a pas à charger ces schémas.
 */

export const REPORT_CONSIDERATIONS = ["counted", "late", "replaced"] as const;

const detailedReportSchema = z.object({
  id: z.int(),
  zoneId: z.string(),
  answer: z.enum(ANSWERS),
  observedAt: z.iso.datetime(),
  receivedAt: z.iso.datetime(),
  consideration: z.enum(REPORT_CONSIDERATIONS),
  /** Le début du code du téléphone, ou `null` s'il a été effacé. */
  shortPhoneCode: z.nullable(z.string().check(z.maxLength(6))),
});

export type DetailedReport = z.infer<typeof detailedReportSchema>;

export const detailedReportPageSchema = z.object({
  /** Du dernier reçu au plus ancien. */
  reports: z.array(detailedReportSchema),
  /** À passer dans `before` pour lire la suite, ou `null` à la fin. */
  nextBefore: z.nullable(z.int()),
});

export type DetailedReportPage = z.infer<typeof detailedReportPageSchema>;

/** Les raisons de refuser l'accès au tableau de bord. */
export const ADMIN_REFUSALS = ["unauthorized", "forbidden"] as const;

/**
 * Comment une connexion a échoué. L'API l'écrit après le `#` de l'adresse du
 * tableau de bord.
 */
export const SIGN_IN_PROBLEMS = ["refused", "failed", "unavailable"] as const;

export type SignInProblem = (typeof SIGN_IN_PROBLEMS)[number];
