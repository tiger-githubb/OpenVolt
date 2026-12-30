import { zoneListSchema } from "@openvolt/core/api";
import { env, exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

async function readZones() {
  const response = await exports.default.fetch("https://ezo.test/v1/zones");
  expect(response.status).toBe(200);
  const { zones } = zoneListSchema.parse(await response.json());
  return zones;
}

describe("GET /v1/zones", () => {
  it("renvoie les zones, ouvertes au lancement, et les préfectures verrouillées", async () => {
    const zones = await readZones();

    expect(zones.filter(({ status }) => status === "open")).toHaveLength(107);
    expect(zones.filter(({ status }) => status === "locked")).toHaveLength(37);
    expect(zones.find(({ id }) => id === "z044")).toMatchObject({
      id: "z044",
      kind: "local",
      name: "Bè-Kpota",
      prefecture: "Golfe",
      source: "openstreetmap",
      status: "open",
    });
  });

  it("suit le statut de la base, et verrouille une zone qu'elle ne connaît pas", async () => {
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE zone_statuses SET status = 'locked' WHERE zone_id = 'z001'",
      ),
      env.DB.prepare("DELETE FROM zone_statuses WHERE zone_id = 'z002'"),
      env.DB.prepare(
        "INSERT INTO zone_statuses (zone_id, status) VALUES ('z999', 'open')",
      ),
    ]);
    const zones = await readZones();
    const findStatus = (id: string) =>
      zones.find((zone) => zone.id === id)?.status;

    expect(findStatus("z001")).toBe("locked");
    expect(findStatus("z002")).toBe("locked");
    expect(findStatus("z003")).toBe("open");
    expect(findStatus("z999")).toBeUndefined();
  });
});
