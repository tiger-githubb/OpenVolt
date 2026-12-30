import { type OpeningRefusal, openingRefusalSchema } from "@openvolt/core/api";

import { getPhoneCode } from "../report/phone-code";

const SENDING_TIMEOUT_MILLISECONDS = 20_000;

export type OpeningOutcome =
  | { status: "accepted" }
  | { status: "refused"; code: OpeningRefusal }
  /** On ne sait pas si l'envoi est arrivé : réessayer ne compte pas deux fois. */
  | { status: "failed" };

export async function sendOpeningRequest(
  prefectureId: string,
): Promise<OpeningOutcome> {
  try {
    const response = await fetch("/v1/opening-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prefectureId, phoneCode: getPhoneCode() }),
      signal: AbortSignal.timeout(SENDING_TIMEOUT_MILLISECONDS),
    });
    if (response.ok) {
      return { status: "accepted" };
    }
    const { error } = openingRefusalSchema.parse(await response.json());
    return { status: "refused", code: error.code };
  } catch {
    return { status: "failed" };
  }
}
