import type { MapShapes } from "./contours";

// De loin, les limites des petites zones se confondent : elles sont masquées.
const LOCAL_ZONE_CLASSES = {
  openstreetmap:
    "fill-map-zone stroke-map-outline group-data-overview/map:stroke-none",
  hdx: "fill-map-zone stroke-map-outline group-data-overview/map:stroke-none",
  provisional: "fill-map-zone",
};

export function MapDrawing({
  shapes: { zones, layers },
}: {
  shapes: MapShapes;
}) {
  return (
    <g className="*:[vector-effect:non-scaling-stroke]" strokeLinejoin="round">
      <path d={layers.city} className="fill-map-zone" />
      {zones.map(({ zone, path }) => (
        <path
          key={zone.id}
          data-zone-id={zone.id}
          d={path}
          className={
            zone.kind === "prefecture"
              ? "fill-map-locked stroke-map-outline"
              : LOCAL_ZONE_CLASSES[zone.source]
          }
        />
      ))}
      <path
        d={layers.limits}
        className="fill-none stroke-map-provisional group-data-overview/map:hidden"
        strokeDasharray="4 3"
      />
      <path d={layers.water} className="fill-map-water" />
      <path d={layers.sea} className="fill-map-water" />
    </g>
  );
}
