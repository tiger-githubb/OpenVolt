import type { ZoneList } from "@openvolt/core/api";
import { zones } from "@openvolt/core/zones";
import { drizzle } from "drizzle-orm/d1";

import { zoneStatuses } from "./database/schema";

/** Le dépôt donne la liste des zones, la base leur statut. */
export async function listZones(database: D1Database): Promise<ZoneList> {
  const rows = await drizzle(database).select().from(zoneStatuses);
  const statuses = new Map(rows.map(({ zoneId, status }) => [zoneId, status]));
  return {
    zones: zones.map((zone) => ({
      ...zone,
      status: statuses.get(zone.id) ?? "locked",
    })),
  };
}
