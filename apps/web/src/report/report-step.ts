import type { Outcome } from "./send-report";

/** Où en est la personne dans la fiche d'une zone. */
export type Step =
  | { name: "ready" }
  /** De retour à la question, pour corriger une réponse ou en changer. */
  | { name: "answering"; replacesSubmissionId?: string }
  | { name: "sending"; replacesSubmissionId?: string }
  /** Le résultat d'un geste vient de s'afficher et prend le clavier. */
  | { name: "settled"; replacesSubmissionId?: string }
  /** Apprise par un refus, avant que l'état des zones ne l'indique. */
  | { name: "suspended" };

/** La réponse à corriger, gardée tant que la correction n'est pas acceptée. */
export function findReplacedSubmission(step: Step) {
  return "replacesSubmissionId" in step ? step.replacesSubmissionId : undefined;
}

export function findNextStep(
  outcome: Outcome,
  replacesSubmissionId: string | undefined,
): Step {
  const code = outcome.status === "refused" ? outcome.code : undefined;
  if (code === "reports_suspended") {
    return { name: "suspended" };
  }
  // Un autre refus laisse la correction à faire.
  const isStillCorrecting =
    code !== undefined && code !== "invalid_replacement";
  return {
    name: "settled",
    replacesSubmissionId: isStillCorrecting ? replacesSubmissionId : undefined,
  };
}
