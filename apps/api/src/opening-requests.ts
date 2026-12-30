import type {
  OpeningReceipt,
  OpeningRefusal,
  OpeningRequest,
} from "@openvolt/core/api";
import { zones } from "@openvolt/core/zones";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { openingRequests, zoneStatuses } from "./database/schema";

export const OPENING_REFUSAL_ANSWERS = {
  invalid_request: { httpStatus: 400, message: "Requête invalide" },
  unknown_prefecture: {
    httpStatus: 404,
    message: "Préfecture inconnue. Une demande porte sur une préfecture",
  },
  prefecture_open: {
    httpStatus: 409,
    message: "Cette préfecture est déjà ouverte aux signalements",
  },
} as const satisfies Record<
  OpeningRefusal,
  { httpStatus: number; message: string }
>;

type Result = OpeningReceipt | { refusal: OpeningRefusal };

/**
 * Enregistre une demande d'ouverture. La base garantit qu'un téléphone compte
 * une fois par préfecture : une demande répétée reçoit la même confirmation.
 */
export async function receiveOpeningRequest(
  d1: D1Database,
  { prefectureId, phoneCode }: OpeningRequest,
  now: Date,
): Promise<Result> {
  const isPrefecture = zones.some(
    ({ id, kind }) => id === prefectureId && kind === "prefecture",
  );
  if (!isPrefecture) {
    return { refusal: "unknown_prefecture" };
  }

  const database = drizzle(d1);
  const openRows = await database
    .select()
    .from(zoneStatuses)
    .where(
      and(
        eq(zoneStatuses.zoneId, prefectureId),
        eq(zoneStatuses.status, "open"),
      ),
    );
  if (openRows.length > 0) {
    return { refusal: "prefecture_open" };
  }

  await database
    .insert(openingRequests)
    .values({ prefectureId, requestedAt: now, phoneCode })
    .onConflictDoNothing();
  return { prefectureId };
}
