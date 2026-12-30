import { texts } from "../texts";
import type { MapLabel } from "./map-labels";
import { project } from "./view";

type Surrounding = {
  text: string;
  position: [longitude: number, latitude: number];
  /** Largeur disponible, en millièmes de degré. */
  room: number;
};

// Les noms autour des zones, près de Lomé puis à l'échelle du pays.
const SURROUNDINGS: Surrounding[] = [
  { text: texts.map.ghana, position: [1.15, 6.15], room: 60 },
  { text: texts.map.gulfOfGuinea, position: [1.235, 6.085], room: 100 },
  { text: texts.map.gulfOfGuinea, position: [1.3, 5.8], room: 1200 },
  { text: texts.map.ghana, position: [-0.15, 7.6], room: 600 },
  { text: texts.map.benin, position: [2.15, 8.2], room: 600 },
  { text: texts.map.burkinaFaso, position: [0.45, 11.45], room: 1000 },
];

export const surroundingLabels: MapLabel[] = SURROUNDINGS.map(
  ({ text, position, room }) => ({
    key: `${text}-${position.join()}`,
    text,
    tone: "surroundings",
    room,
    ...project(position),
  }),
);
