import type { MapPlacement } from "./map-controller";
import type { MapPoint } from "./view";

/** Un nom à écrire sur la carte, du plus important au moins important. */
export type MapLabel = MapPoint & {
  key: string;
  text: string;
  tone: "zone" | "prefecture" | "surroundings";
  /** Dessiné au-dessus du nom. */
  icon?: "lock" | "home";
  /** Largeur de l'endroit nommé. Un nom trop long pour lui reste caché. */
  room: number;
};

const LINE_HEIGHT_PIXELS = 18;
const ICON_HEIGHTS_PIXELS = { lock: 18, home: 34 };
const MARGIN_PIXELS = 4;
/** Un nom peut dépasser un peu de sa zone et rester clair. */
const MAXIMUM_OVERFLOW = 1.1;

type Box = { left: number; top: number; right: number; bottom: number };

function overlaps(first: Box, second: Box) {
  return (
    first.left < second.right &&
    second.left < first.right &&
    first.top < second.bottom &&
    second.top < first.bottom
  );
}

/**
 * Place les noms dessinés dans `group`, dans le même ordre que `labels`.
 *
 * Le choix des noms ne dépend que du zoom : pendant un déplacement, aucun nom
 * n'apparaît ni ne disparaît, et un seul élément bouge.
 */
export function createLabelPlacer(group: SVGGElement, labels: MapLabel[]) {
  const elements = [...group.querySelectorAll<SVGGElement>(":scope > g")];
  let textWidths = measureTexts();
  let placedScale = 0;

  function measureTexts() {
    return elements.map(
      (element) => element.querySelector("text")?.getComputedTextLength() ?? 0,
    );
  }

  function toBox(label: MapLabel, width: number, scale: number): Box {
    const halfWidth = width / 2 + MARGIN_PIXELS;
    const halfHeight = LINE_HEIGHT_PIXELS / 2;
    const iconHeight = label.icon ? ICON_HEIGHTS_PIXELS[label.icon] : 0;
    return {
      left: label.x * scale - halfWidth,
      right: label.x * scale + halfWidth,
      top: label.y * scale - halfHeight - iconHeight,
      bottom: label.y * scale + halfHeight,
    };
  }

  function placeAll(scale: number) {
    const usedBoxes: Box[] = [];
    labels.forEach((label, index) => {
      const width = textWidths[index] ?? 0;
      const box = toBox(label, width, scale);
      const isVisible =
        width <= label.room * scale * MAXIMUM_OVERFLOW &&
        !usedBoxes.some((used) => overlaps(used, box));
      const element = elements[index];
      element?.setAttribute("visibility", isVisible ? "visible" : "hidden");
      if (isVisible) {
        usedBoxes.push(box);
        element?.setAttribute(
          "transform",
          `translate(${label.x * scale} ${label.y * scale})`,
        );
      }
    });
    placedScale = scale;
  }

  return {
    place: ({ x, y, scale }: MapPlacement) => {
      if (scale !== placedScale) {
        placeAll(scale);
      }
      group.setAttribute("transform", `translate(${x} ${y})`);
    },
    /** À appeler quand la police est chargée : les noms changent de largeur. */
    measureAgain: () => {
      textWidths = measureTexts();
      placeAll(placedScale);
    },
  };
}
