import { type Zone, zones } from "@openvolt/core/zones";
import * as z from "zod/mini";

import hdxUrl from "./contours/hdx.geojson?url";
import openStreetMapUrl from "./contours/openstreetmap.geojson?url";
import provisionalUrl from "./contours/provisional.geojson?url";
import { type MapPoint, project } from "./view";

// Du moins sûr au plus sûr : le contour le mieux connu se dessine par-dessus.
export const contourUrls = [provisionalUrl, hdxUrl, openStreetMapUrl];

const positionSchema = z.tuple([z.number(), z.number()]);
const lineSchema = z.array(positionSchema);

const geometrySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("MultiPolygon"),
    coordinates: z.array(z.array(lineSchema)),
  }),
  z.object({
    type: z.literal("MultiLineString"),
    coordinates: z.array(lineSchema),
  }),
]);

const contourFileSchema = z.object({
  features: z.array(
    z.object({
      properties: z.union([
        z.object({ id: z.string(), label: positionSchema }),
        z.object({ layer: z.enum(["water", "sea", "city", "limits"]) }),
      ]),
      geometry: geometrySchema,
    }),
  ),
});

type Geometry = z.infer<typeof geometrySchema>;

export type ZoneShape = {
  zone: Zone;
  path: string;
  /** Où écrire le nom. */
  label: MapPoint;
  width: number;
};

export type MapShapes = {
  zones: ZoneShape[];
  /** Le tracé de chaque couche qui n'est pas une zone. */
  layers: Partial<Record<"water" | "sea" | "city" | "limits", string>>;
};

function toLines(geometry: Geometry) {
  return geometry.type === "MultiPolygon"
    ? geometry.coordinates.flat()
    : geometry.coordinates;
}

function toPath(geometry: Geometry) {
  const end = geometry.type === "MultiPolygon" ? "Z" : "";
  return toLines(geometry)
    .map((line) => {
      const points = line.map((position) => {
        const { x, y } = project(position);
        return `${x.toFixed(2)} ${y.toFixed(2)}`;
      });
      return `M${points.join("L")}${end}`;
    })
    .join("");
}

function measureWidth(geometry: Geometry) {
  const horizontal = toLines(geometry)
    .flat()
    .map((position) => project(position).x);
  return Math.max(...horizontal) - Math.min(...horizontal);
}

async function loadContourFile(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Contours indisponibles (${response.status})`);
  }
  return contourFileSchema.parse(await response.json());
}

/** Charge les trois fichiers. Les zones gardent leur ordre d'empilement. */
export async function loadMapShapes(): Promise<MapShapes> {
  const files = await Promise.all(contourUrls.map(loadContourFile));
  const zonesById = new Map(zones.map((zone) => [zone.id, zone]));
  const shapes: MapShapes = { zones: [], layers: {} };

  for (const { properties, geometry } of files.flatMap(
    (file) => file.features,
  )) {
    if ("layer" in properties) {
      shapes.layers[properties.layer] = toPath(geometry);
      continue;
    }
    const zone = zonesById.get(properties.id);
    if (zone) {
      shapes.zones.push({
        zone,
        path: toPath(geometry),
        label: project(properties.label),
        width: measureWidth(geometry),
      });
    }
  }
  return shapes;
}
