/** Une position sur la carte, en millièmes de degré. */
export type MapPoint = { x: number; y: number };

/** Ce qu'on regarde : le point placé au centre et le nombre de pixels par unité. */
export type MapView = MapPoint & { scale: number };

export type MapBounds = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type Size = { width: number; height: number };

// Un degré de longitude est un peu plus court qu'un degré de latitude.
// La valeur est celle de Lomé, où la carte se regarde de près.
const LONGITUDE_RATIO = Math.cos((6.2 * Math.PI) / 180);
const UNITS_PER_DEGREE = 1000;
const NORTH = 12;
/** Un millième de degré de latitude. */
export const METERS_PER_UNIT = 111;

export function project([longitude, latitude]: [number, number]): MapPoint {
  return {
    x: longitude * LONGITUDE_RATIO * UNITS_PER_DEGREE,
    y: (NORTH - latitude) * UNITS_PER_DEGREE,
  };
}

function boundsBetween(
  northWest: [number, number],
  southEast: [number, number],
): MapBounds {
  const start = project(northWest);
  const end = project(southEast);
  return { left: start.x, top: start.y, right: end.x, bottom: end.y };
}

export const LOME_BOUNDS = boundsBetween([1.11, 6.204], [1.312, 6.1]);
export const TOGO_BOUNDS = boundsBetween([-0.15, 11.15], [1.81, 6.09]);

/** Pour que l'endroit montré ne touche pas les bords. */
const FIT_MARGIN_PIXELS = 12;

/** La vue la plus proche qui contient tout l'endroit demandé. */
export function fitBounds(bounds: MapBounds, size: Size): MapView {
  return {
    x: (bounds.left + bounds.right) / 2,
    y: (bounds.top + bounds.bottom) / 2,
    scale: Math.min(
      (size.width - 2 * FIT_MARGIN_PIXELS) / (bounds.right - bounds.left),
      (size.height - 2 * FIT_MARGIN_PIXELS) / (bounds.bottom - bounds.top),
    ),
  };
}

/** Laisse voir les voisins : une zone seule à l'écran ne se reconnaît pas. */
const SURROUNDINGS_RATIO = 0.75;
const MINIMUM_SURROUNDINGS = 5;

/** Agrandit un cadre pour montrer aussi ce qui entoure la zone. */
export function addSurroundings(bounds: MapBounds): MapBounds {
  const size = Math.max(bounds.right - bounds.left, bounds.bottom - bounds.top);
  const margin = Math.max(size * SURROUNDINGS_RATIO, MINIMUM_SURROUNDINGS);
  return {
    left: bounds.left - margin,
    top: bounds.top - margin,
    right: bounds.right + margin,
    bottom: bounds.bottom + margin,
  };
}

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

/** Zoome en gardant sous le doigt le point visé, en pixels depuis le centre. */
export function zoomAround(
  view: MapView,
  scale: number,
  offset: MapPoint,
): MapView {
  const shift = 1 / view.scale - 1 / scale;
  return {
    x: view.x + offset.x * shift,
    y: view.y + offset.y * shift,
    scale,
  };
}

/** Une étape entre deux vues. Le trajet suit le zoom pour paraître régulier. */
export function interpolateView(
  from: MapView,
  to: MapView,
  progress: number,
): MapView {
  const scale = from.scale * (to.scale / from.scale) ** progress;
  const isZooming = Math.abs(to.scale / from.scale - 1) > 0.001;
  const travel = isZooming
    ? (1 / scale - 1 / from.scale) / (1 / to.scale - 1 / from.scale)
    : progress;
  return {
    x: from.x + (to.x - from.x) * travel,
    y: from.y + (to.y - from.y) * travel,
    scale,
  };
}
