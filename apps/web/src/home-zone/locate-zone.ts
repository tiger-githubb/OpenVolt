import { MILLISECONDS_PER_MINUTE } from "@openvolt/core/confidence";
import type { Zone } from "@openvolt/core/zones";

import { loadMapShapes, type ZoneShape } from "../map/contours";
import { clamp, type MapPoint, METERS_PER_UNIT, project } from "../map/view";

/** Un GPS qui démarre en intérieur est lent, mais l'attente doit finir. */
const POSITION_TIMEOUT_MILLISECONDS = 15_000;
const POSITION_MAXIMUM_AGE_MILLISECONDS = 5 * MILLISECONDS_PER_MINUTE;
/**
 * Des vides de la commune de Lomé n'appartiennent à aucune zone. On y est au
 * plus à 480 m d'un quartier. Plus loin, la zone proposée serait un hasard.
 */
const NEARBY_METERS = 500;
/** Valeur fixée par la norme : `GeolocationPositionError.PERMISSION_DENIED`. */
const PERMISSION_DENIED = 1;

export type PositionProblem = "denied" | "unavailable" | "outside";

export type LocationResult =
  | { status: "found"; zone: Zone }
  /** Dans aucune zone, mais tout près de celle-ci. */
  | { status: "nearby"; zone: Zone }
  | { status: PositionProblem };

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

function measureDistanceToEdge(
  point: MapPoint,
  start: MapPoint,
  end: MapPoint,
) {
  const width = end.x - start.x;
  const height = end.y - start.y;
  const lengthSquared = width ** 2 + height ** 2;
  const along =
    ((point.x - start.x) * width + (point.y - start.y) * height) /
    (lengthSquared || 1);
  const progress = clamp(along, 0, 1);
  return Math.hypot(
    start.x + progress * width - point.x,
    start.y + progress * height - point.y,
  );
}

/** La distance d'un point extérieur au bord le plus proche de la zone. */
function measureDistance({ rings }: ZoneShape, point: MapPoint) {
  const distances = rings.flatMap((ring) =>
    ring.map((end, index) =>
      measureDistanceToEdge(point, ring.at(index - 1) ?? end, end),
    ),
  );
  return Math.min(...distances) * METERS_PER_UNIT;
}

function findNearby(shapes: ZoneShape[], point: MapPoint): LocationResult {
  let nearest: { zone: Zone; distance: number } | undefined;
  for (const shape of shapes) {
    const distance = measureDistance(shape, point);
    if (distance <= (nearest?.distance ?? NEARBY_METERS)) {
      nearest = { zone: shape.zone, distance };
    }
  }
  return nearest
    ? { status: "nearby", zone: nearest.zone }
    : { status: "outside" };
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
      : findNearby(zones, position.point);
  } catch {
    return { status: "unavailable" };
  }
}
