import type { Zone } from "@openvolt/core/zones";

import { loadMapShapes, type ZoneShape } from "../map/contours";
import { type MapPoint, project } from "../map/view";

/** Un GPS qui démarre en intérieur est lent, mais l'attente doit finir. */
const POSITION_TIMEOUT_MILLISECONDS = 15_000;
const POSITION_MAXIMUM_AGE_MILLISECONDS = 5 * 60_000;
/** Valeur fixée par la norme : `GeolocationPositionError.PERMISSION_DENIED`. */
const PERMISSION_DENIED = 1;

export type PositionProblem = "denied" | "unavailable" | "outside";

export type LocationResult =
  { status: "found"; zone: Zone } | { status: PositionProblem };

type PositionResult =
  { status: "found"; point: MapPoint } | { status: "denied" | "unavailable" };

function readPosition(): Promise<PositionResult> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) {
      resolve({ status: "unavailable" });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = project([coords.longitude, coords.latitude]);
        resolve({ status: "found", point });
      },
      ({ code }) => {
        resolve({
          status: code === PERMISSION_DENIED ? "denied" : "unavailable",
        });
      },
      {
        // Un quartier fait souvent moins de 500 m de large.
        enableHighAccuracy: true,
        timeout: POSITION_TIMEOUT_MILLISECONDS,
        maximumAge: POSITION_MAXIMUM_AGE_MILLISECONDS,
      },
    );
  });
}

/** Un point est dedans si une ligne partant de lui croise un nombre impair de bords. */
function contains({ rings }: ZoneShape, point: MapPoint) {
  let isInside = false;
  for (const ring of rings) {
    ring.forEach((end, index) => {
      const start = ring.at(index - 1) ?? end;
      const crossesHeight = start.y > point.y !== end.y > point.y;
      if (
        crossesHeight &&
        point.x <
          start.x +
            ((point.y - start.y) / (end.y - start.y)) * (end.x - start.x)
      ) {
        isInside = !isInside;
      }
    });
  }
  return isInside;
}

/** Trouve la zone de la personne. Tout se calcule ici : rien n'est envoyé. */
export async function locateZone(): Promise<LocationResult> {
  const position = await readPosition();
  if (position.status !== "found") {
    return position;
  }
  try {
    const { zones } = await loadMapShapes();
    // Les contours se recouvrent un peu : celui du dessus est le plus sûr.
    const shape = zones.findLast((zone) => contains(zone, position.point));
    return shape
      ? { status: "found", zone: shape.zone }
      : { status: "outside" };
  } catch {
    return { status: "unavailable" };
  }
}
