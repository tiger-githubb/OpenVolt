import { type ReportReceipt, reportReceiptSchema } from "@openvolt/core/api";
import * as z from "zod/mini";

import { createStoredText } from "../stored-text";

/** Bien plus que le cache du serveur : au-delà, une mise à jour en tient compte. */
const USEFUL_MILLISECONDS = 5 * 60_000;

const storedReceipts = createStoredText("ezo.latest-receipts");

/**
 * L'état renvoyé après chaque réponse récente de ce téléphone. Gardé pour que
 * la réponse reste visible si la page est rechargée avant la fin du cache.
 */
export function readLatestReceipts(): ReportReceipt[] {
  try {
    return z
      .array(reportReceiptSchema)
      .parse(JSON.parse(storedReceipts.read() ?? "[]"));
  } catch {
    return [];
  }
}

/** Compare seulement des heures du serveur. */
export function saveLatestReceipt(receipt: ReportReceipt) {
  const time = Date.parse(receipt.calculatedAt);
  const known = readLatestReceipts();
  const isOutdated = known.some(
    ({ calculatedAt, zone }) =>
      zone.id === receipt.zone.id && Date.parse(calculatedAt) > time,
  );
  if (isOutdated) {
    return;
  }
  const others = known.filter(
    ({ calculatedAt, zone }) =>
      zone.id !== receipt.zone.id &&
      time - Date.parse(calculatedAt) < USEFUL_MILLISECONDS,
  );
  storedReceipts.write(JSON.stringify([...others, receipt]));
}
