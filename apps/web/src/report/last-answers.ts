import { ANSWERS } from "@openvolt/core/confidence";
import { useSyncExternalStore } from "react";
import * as z from "zod/mini";

import { createStoredText } from "../stored-text";

/** Au-delà, « Toujours pas de courant » n'aurait plus de sens. */
const MEMORY_MILLISECONDS = 24 * 60 * 60 * 1000;

const lastAnswersSchema = z.record(
  z.string(),
  z.object({
    submissionId: z.uuid(),
    answer: z.enum(ANSWERS),
    /** À l'heure de ce téléphone. */
    observedAt: z.int(),
  }),
);

type LastAnswers = z.infer<typeof lastAnswersSchema>;
export type LastAnswer = LastAnswers[string];

const storedAnswers = createStoredText("ezo.last-answers");

function parseAnswers(text: string | null): LastAnswers {
  try {
    return lastAnswersSchema.parse(JSON.parse(text ?? "{}"));
  } catch {
    return {};
  }
}

function isRemembered({ observedAt }: LastAnswer, now: number) {
  return now - observedAt <= MEMORY_MILLISECONDS;
}

/** Remplace la réponse retenue dans la zone, ou l'oublie. */
function writeLastAnswer(zoneId: string, answer?: LastAnswer) {
  const others = Object.entries(parseAnswers(storedAnswers.read())).filter(
    ([id, other]) => id !== zoneId && isRemembered(other, Date.now()),
  );
  const answers = Object.fromEntries(others);
  storedAnswers.write(
    JSON.stringify(answer ? { ...answers, [zoneId]: answer } : answers),
  );
}

/** Ignore une réponse donnée avant celle qui est déjà retenue. */
export function saveLastAnswer(zoneId: string, answer: LastAnswer) {
  const known = parseAnswers(storedAnswers.read())[zoneId];
  // Une heure à venir vient d'un téléphone qui était mal réglé.
  const isOutdated =
    known !== undefined &&
    known.observedAt > answer.observedAt &&
    known.observedAt <= Date.now();
  if (!isOutdated) {
    writeLastAnswer(zoneId, answer);
  }
}

/** Oublie une réponse qui ne peut plus être corrigée. */
export function forgetLastAnswer(zoneId: string, submissionId?: string) {
  const known = parseAnswers(storedAnswers.read())[zoneId];
  if (known?.submissionId === submissionId) {
    writeLastAnswer(zoneId);
  }
}

/** La dernière réponse de ce téléphone dans une zone. */
export function useLastAnswer(zoneId: string, now: number) {
  const text = useSyncExternalStore(
    storedAnswers.subscribe,
    storedAnswers.read,
    () => null,
  );
  const answer = parseAnswers(text)[zoneId];
  return answer && isRemembered(answer, now) ? answer : undefined;
}
