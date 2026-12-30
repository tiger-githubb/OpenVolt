import { describe, expect, it } from "vitest";

import { ageZoneStatus } from "../src/aging";
import type { ZoneStatus } from "../src/api";

const NOW = new Date("2026-06-01T12:00:00.000Z");

function minutesAgo(minutes: number) {
  return new Date(NOW.getTime() - minutes * 60_000).toISOString();
}

const NO_ANSWER = { count: 0, lastObservedAt: null };

/** Un état reçu plus tôt, resté affiché faute de mise à jour. */
const LIKELY_OUTAGE: ZoneStatus = {
  id: "z044",
  state: "outage_likely",
  shade: 1,
  isPartial: false,
  isReturnToConfirm: false,
  outage: { count: 4, lastObservedAt: minutesAgo(20) },
  power: NO_ANSWER,
  lastReport: { answer: "outage", observedAt: minutesAgo(20) },
  teamPowerAt: null,
};

const PARTIAL_OUTAGE: ZoneStatus = {
  ...LIKELY_OUTAGE,
  isPartial: true,
  power: { count: 3, lastObservedAt: minutesAgo(10) },
};

describe("Un état resté affiché sans mise à jour", () => {
  it("ne change pas tant qu'aucune limite n'est passée", () => {
    expect(ageZoneStatus(LIKELY_OUTAGE, NOW)).toEqual(LIKELY_OUTAGE);
    expect(ageZoneStatus(PARTIAL_OUTAGE, NOW)).toEqual(PARTIAL_OUTAGE);
  });

  it("n'affirme plus une coupure après 2 heures, mais garde le rappel", () => {
    const outage = { count: 4, lastObservedAt: minutesAgo(120) };
    expect(ageZoneStatus({ ...LIKELY_OUTAGE, outage }, NOW).state).toBe(
      "outage_likely",
    );

    const expired = { count: 4, lastObservedAt: minutesAgo(121) };
    expect(ageZoneStatus({ ...LIKELY_OUTAGE, outage: expired }, NOW)).toEqual({
      ...LIKELY_OUTAGE,
      state: "no_information",
      shade: null,
      outage: NO_ANSWER,
    });
  });

  it("n'affirme plus la présence de courant après 2 heures", () => {
    const status: ZoneStatus = {
      ...LIKELY_OUTAGE,
      state: "power_available",
      outage: NO_ANSWER,
      power: { count: 3, lastObservedAt: minutesAgo(121) },
    };
    expect(ageZoneStatus(status, NOW).state).toBe("no_information");
  });

  it("une coupure n'est plus partielle quand un groupe n'est plus récent", () => {
    const outage = { count: 4, lastObservedAt: minutesAgo(30) };
    expect(ageZoneStatus({ ...PARTIAL_OUTAGE, outage }, NOW)).toMatchObject({
      state: "power_available",
      shade: 1,
      isPartial: false,
    });
  });
});
