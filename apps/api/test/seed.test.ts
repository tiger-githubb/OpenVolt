import { zoneStatusListSchema } from "@openvolt/core/api";
import { env, exports } from "cloudflare:workers";
import { beforeAll, expect, it } from "vitest";

import seed from "../seeds/local.sql?raw";

beforeAll(async () => {
  await caches.default.delete("https://ezo.test/v1/zones/status");
});

it("les données fictives montrent chaque état, chaque nuance et chaque précision", async () => {
  await env.DB.prepare(seed).run();
  const response = await exports.default.fetch(
    "https://ezo.test/v1/zones/status",
  );
  const { zones } = zoneStatusListSchema.parse(await response.json());
  const shown = new Set(zones.map(({ state, shade }) => `${state} ${shade}`));

  expect([...shown].sort()).toEqual([
    "no_information null",
    "outage_likely 1",
    "outage_likely 2",
    "outage_likely 3",
    "outage_unconfirmed 1",
    "outage_unconfirmed 2",
    "power_available 1",
    "power_available 2",
    "power_unconfirmed 1",
    "power_unconfirmed 2",
  ]);
  expect(zones.some(({ isPartial }) => isPartial)).toBe(true);
  expect(zones.some(({ isReturnToConfirm }) => isReturnToConfirm)).toBe(true);

  const silent = zones.filter(({ state }) => state === "no_information");
  expect(silent.some(({ lastReport }) => lastReport)).toBe(true);
  expect(silent.some(({ lastReport }) => !lastReport)).toBe(true);
});
