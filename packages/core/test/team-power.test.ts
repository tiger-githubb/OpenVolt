import { describe, expect, it } from "vitest";

import { keepTeamPower } from "../src/team-power";

const NOW = new Date("2026-06-08T12:00:00.000Z");
const NOTED_AT = "2026-06-05T12:00:00.000Z";
const BEFORE = "2026-06-05T11:00:00.000Z";
const AFTER = "2026-06-05T13:00:00.000Z";

describe("Le courant noté par l'équipe", () => {
  it("reste valable 7 jours", () => {
    const teamPowerAt = "2026-06-01T12:00:00.000Z";
    expect(keepTeamPower({ teamPowerAt, lastReport: null }, NOW)).toBe(
      teamPowerAt,
    );
    const later = new Date(NOW.getTime() + 1);
    expect(keepTeamPower({ teamPowerAt, lastReport: null }, later)).toBeNull();
  });

  it("s'efface devant une absence de courant signalée après", () => {
    const keep = (answer: "outage" | "power", observedAt: string) =>
      keepTeamPower(
        { teamPowerAt: NOTED_AT, lastReport: { answer, observedAt } },
        NOW,
      );
    expect(keep("outage", AFTER)).toBeNull();
    expect(keep("outage", NOTED_AT)).toBeNull();
    expect(keep("outage", BEFORE)).toBe(NOTED_AT);
    expect(keep("power", AFTER)).toBe(NOTED_AT);
  });

  it("n'est pas inventé", () => {
    expect(
      keepTeamPower({ teamPowerAt: null, lastReport: null }, NOW),
    ).toBeNull();
  });
});
