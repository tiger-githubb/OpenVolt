import { describe, expect, it } from "vitest";

import type { ZoneStatus } from "../src/api";
import type { ZoneState } from "../src/confidence";
import { listOutages } from "../src/outages";

/** Une zone dont chaque groupe a répondu à l'heure donnée, « 11:50 » par exemple. */
function describeZone(
  id: string,
  state: ZoneState,
  times: { outage?: string; power?: string } = {},
): ZoneStatus {
  const group = (time: string | undefined) => ({
    count: time ? 1 : 0,
    lastObservedAt: time ? `2026-06-01T${time}:00.000Z` : null,
  });
  return {
    id,
    state,
    shade: null,
    isPartial: false,
    isReturnToConfirm: false,
    outage: group(times.outage),
    power: group(times.power),
    lastReport: null,
    teamPowerAt: null,
  };
}

const listIds = (statuses: ZoneStatus[]) =>
  listOutages(statuses).map(({ id }) => id);

describe("Coupures en ce moment", () => {
  it("ne garde que les zones coupées", () => {
    expect(
      listIds([
        describeZone("z001", "no_information"),
        describeZone("z002", "power_unconfirmed", { power: "11:50" }),
        describeZone("z003", "outage_unconfirmed", { outage: "11:50" }),
        describeZone("z004", "power_available", {
          outage: "11:00",
          power: "11:50",
        }),
      ]),
    ).toEqual(["z003"]);
  });

  it("met les coupures probables avant celles à confirmer, même plus récentes", () => {
    expect(
      listIds([
        describeZone("z001", "outage_unconfirmed", { outage: "11:59" }),
        describeZone("z002", "outage_likely", { outage: "10:10" }),
      ]),
    ).toEqual(["z002", "z001"]);
  });

  it("va de la plus récente à la plus ancienne dans chaque groupe", () => {
    expect(
      listIds([
        describeZone("z001", "outage_likely", { outage: "11:20" }),
        describeZone("z002", "outage_unconfirmed", { outage: "10:30" }),
        describeZone("z003", "outage_likely", { outage: "11:50" }),
        describeZone("z004", "outage_unconfirmed", { outage: "11:40" }),
        describeZone("z005", "outage_likely", { outage: "11:30" }),
      ]),
    ).toEqual(["z003", "z005", "z001", "z004", "z002"]);
  });

  it("ne rajeunit pas une coupure avec un retour signalé", () => {
    expect(
      listIds([
        describeZone("z001", "outage_likely", {
          outage: "11:20",
          power: "11:59",
        }),
        describeZone("z002", "outage_likely", { outage: "11:30" }),
      ]),
    ).toEqual(["z002", "z001"]);
  });

  it("ne modifie pas la liste reçue", () => {
    const statuses = [
      describeZone("z001", "outage_unconfirmed", { outage: "11:20" }),
      describeZone("z002", "outage_likely", { outage: "11:30" }),
    ];
    listOutages(statuses);
    expect(statuses.map(({ id }) => id)).toEqual(["z001", "z002"]);
  });
});
