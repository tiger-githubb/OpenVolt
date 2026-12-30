import { zones } from "@openvolt/core/zones";

const zonesById = new Map(zones.map((zone) => [zone.id, zone]));

/** Une zone retirée du dépôt garde ses signalements : montrer son identifiant. */
export function findZoneName(id: string) {
  const zone = zonesById.get(id);
  return {
    name: zone?.name ?? id,
    prefecture: zone?.prefecture ?? "",
  };
}
