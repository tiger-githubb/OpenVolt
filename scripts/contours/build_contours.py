"""Prépare les contours affichés par la carte. Mode d'emploi dans README.md."""

import gzip
import json
from collections import defaultdict
from pathlib import Path

import shapely
from shapely.geometry import (
    LineString,
    MultiLineString,
    MultiPoint,
    MultiPolygon,
    Point,
    Polygon,
    box,
    mapping,
    shape,
)
from shapely.ops import linemerge, polygonize, polylabel, unary_union, voronoi_diagram

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
OUTPUT = ROOT / "apps/web/src/map/contours"

# Commune de Lomé, dessinée sous ses quartiers pour combler les vides.
LOME_CODE = "TGO.003.005.001"

# En degrés. 0,001 degré vaut environ 110 mètres.
OPEN_ZONE_TOLERANCE = 0.0004
PREFECTURE_TOLERANCE = 0.006
COASTLINE_TOLERANCE = 0.0005
WATER_TOLERANCE = 0.0004
SMALLEST_WATER_AREA = 1.2e-6
LABEL_PRECISION = 0.0005
COORDINATE_DECIMALS = 5

OPENSTREETMAP = {
    "name": "Les contributeurs d’OpenStreetMap",
    "url": "https://www.openstreetmap.org/copyright",
    "license": "ODbL 1.0",
    "licenseUrl": "https://opendatacommons.org/licenses/odbl/1-0/",
}
HDX = {
    "name": "OCHA, limites administratives du Togo (COD-AB), d’après GAUL, sur HDX",
    "url": "https://data.humdata.org/dataset/cod-ab-tgo",
    "license": "CC BY-IGO 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0/igo/",
}


def read_source(name):
    with gzip.open(HERE / "sources" / f"{name}.gz", "rt", encoding="utf-8") as file:
        return json.load(file)


def line_from(points):
    return LineString([(point["lon"], point["lat"]) for point in points])


def area_from_osm(element):
    """Assemble les lignes d'un élément OpenStreetMap en surface."""
    if element["type"] == "way":
        return unary_union(list(polygonize([line_from(element["geometry"])])))

    lines = defaultdict(list)
    for member in element["members"]:
        if member["type"] == "way":
            side = "inner" if member["role"] == "inner" else "outer"
            lines[side].append(line_from(member["geometry"]))
    outer = unary_union(list(polygonize(lines["outer"])))
    return outer.difference(unary_union(list(polygonize(lines["inner"]))))


def build_quarters(origins):
    """Les quartiers de Lomé, tels que dessinés dans OpenStreetMap."""
    elements = {
        element["id"]: element for element in read_source("osm-quarters.json")["elements"]
    }
    areas = [area_from_osm(elements[osm_id]) for osm_id in origins.values()]
    simplified = shapely.coverage_simplify(areas, OPEN_ZONE_TOLERANCE)
    return dict(zip(origins, simplified))


def build_administrative_areas(origins):
    """Les cantons ouverts, par code de canton, et le reste par préfecture.

    Tout est simplifié ensemble : deux voisins gardent exactement la même limite.
    """
    open_cantons = {*origins["cantons"].values(), *origins["splitCantons"], LOME_CODE}
    groups = defaultdict(list)
    for feature in read_source("hdx-admin3.geojson")["features"]:
        canton = feature["properties"]["adm3_pcode"]
        prefecture = feature["properties"]["adm2_pcode"]
        code = canton if canton in open_cantons else prefecture
        groups[code].append(shape(feature["geometry"]))

    areas = [unary_union(cantons) for cantons in groups.values()]
    fine = dict(zip(groups, shapely.coverage_simplify(areas, OPEN_ZONE_TOLERANCE)))
    locked = {code: fine[code] for code in origins["prefectures"].values()}
    return fine | simplify_prefectures(locked, togo=unary_union(list(fine.values())))


def simplify_prefectures(prefectures, togo):
    """Simplifie davantage ce qui se voit de loin.

    Le bord de l'ensemble n'est pas simplifié. L'extérieur du pays en fait partie :
    ce bord se réduit donc aux limites avec les zones ouvertes, qui restent exactes.
    """
    abroad = box(*togo.buffer(1).bounds).difference(togo)
    simplified = shapely.coverage_simplify(
        [*prefectures.values(), abroad], PREFECTURE_TOLERANCE, simplify_boundary=False
    )
    return dict(zip(prefectures, simplified))


def split_canton(canton, places):
    """Partage un canton : chaque endroit va au lieu connu le plus proche."""
    points = {zone_id: Point(place["point"]) for zone_id, place in places.items()}
    cells = voronoi_diagram(MultiPoint(list(points.values())), envelope=canton)
    zones = {}
    for zone_id, point in points.items():
        if not canton.contains(point):
            raise ValueError(f"{zone_id} : le lieu est hors de son canton")
        cell = next(cell for cell in cells.geoms if cell.contains(point))
        zones[zone_id] = keep_surfaces(cell.intersection(canton))
    return zones


def keep_surfaces(area):
    parts = [part for part in shapely.get_parts(area) if part.geom_type == "Polygon"]
    return unary_union(parts)


def build_sea():
    """La mer, sous le trait de côte. Il est prolongé tout droit des deux côtés."""
    lines = [
        line_from(element["geometry"])
        for element in read_source("osm-coastline.json")["elements"]
        if element["geometry"][0] != element["geometry"][-1]
    ]
    coast = max(shapely.get_parts(linemerge(lines)), key=lambda line: line.length)
    points = list(coast.simplify(COASTLINE_TOLERANCE).coords)
    if points[0][0] > points[-1][0]:
        points.reverse()
    west, east = points[0], points[-1]
    return Polygon(
        [(-30, west[1] - 6), *points, (30, east[1] + 3), (30, -20), (-30, -20)]
    )


def build_inland_water(sea):
    areas = [area_from_osm(element) for element in read_source("osm-water.json")["elements"]]
    water = unary_union(areas).difference(sea)
    large = [part for part in shapely.get_parts(water) if part.area > SMALLEST_WATER_AREA]
    return unary_union(large).simplify(WATER_TOLERANCE)


def find_provisional_limits(provisional, firm):
    """Les limites qui ne suivent pas aussi celles d'une zone mieux connue."""
    limits = unary_union([area.boundary for area in provisional])
    known = unary_union([area.boundary for area in firm])
    return linemerge(shapely.get_parts(limits.difference(known)).tolist())


def round_coordinates(value):
    if isinstance(value, (list, tuple)):
        return [round_coordinates(item) for item in value]
    return round(value, COORDINATE_DECIMALS)


def to_feature(geometry, properties):
    parts = shapely.get_parts(geometry).tolist()
    collection = MultiLineString if parts[0].geom_type == "LineString" else MultiPolygon
    whole = mapping(collection(parts))
    return {
        "type": "Feature",
        "properties": properties,
        "geometry": {
            "type": whole["type"],
            "coordinates": round_coordinates(whole["coordinates"]),
        },
    }


def to_zone_features(zones, hidden_by=None):
    """Place aussi le nom, au plus large de la partie visible."""
    features = []
    for zone_id, area in sorted(zones.items()):
        visible = area.difference(hidden_by) if hidden_by else area
        largest = max(shapely.get_parts(visible), key=lambda part: part.area)
        label = polylabel(largest, LABEL_PRECISION)
        features.append(
            to_feature(area, {"id": zone_id, "label": round_coordinates((label.x, label.y))})
        )
    return features


def write_contours(name, license_, attributions, features):
    header = {"type": "FeatureCollection", "license": license_, "attributions": attributions}
    opening = json.dumps(header, ensure_ascii=False)[:-1]
    lines = [json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in features]
    path = OUTPUT / f"{name}.geojson"
    path.write_text(f'{opening}, "features": [\n' + ",\n".join(lines) + "\n]}\n", "utf-8")
    print(f"{path.relative_to(ROOT)} : {len(features)} éléments, {path.stat().st_size // 1024} Ko")


def check_zone_list(built):
    """Chaque zone de la liste partagée a un contour, de la source annoncée."""
    zones = json.loads((ROOT / "packages/core/src/zones.json").read_text("utf-8"))
    listed = {(zone["source"], zone["id"]) for zone in zones}
    drawn = {(source, zone_id) for source, areas in built.items() for zone_id in areas}
    if listed != drawn:
        raise ValueError(f"Liste et contours diffèrent : {sorted(listed ^ drawn)}")


def main():
    origins = json.loads((HERE / "zone-origins.json").read_text("utf-8"))
    quarters = build_quarters(origins["quarters"])
    areas = build_administrative_areas(origins)
    codes = origins["cantons"] | origins["prefectures"]
    administrative = {zone_id: areas[code] for zone_id, code in codes.items()}
    provisional = {}
    for code, places in origins["splitCantons"].items():
        provisional.update(split_canton(areas[code], places))
    check_zone_list(
        {"openstreetmap": quarters, "hdx": administrative, "provisional": provisional}
    )

    sea = build_sea()
    city = areas[LOME_CODE]
    limits = find_provisional_limits(
        provisional.values(), [*administrative.values(), city]
    )
    write_contours(
        "openstreetmap",
        OPENSTREETMAP["license"],
        [OPENSTREETMAP],
        [
            *to_zone_features(quarters),
            to_feature(build_inland_water(sea), {"layer": "water"}),
            to_feature(sea, {"layer": "sea"}),
        ],
    )
    write_contours(
        "hdx",
        HDX["license"],
        [HDX],
        [*to_zone_features(administrative), to_feature(city, {"layer": "city"})],
    )
    write_contours(
        "provisional",
        "À vérifier avant publication : combine des données ODbL et CC BY-IGO",
        [OPENSTREETMAP, HDX],
        [*to_zone_features(provisional), to_feature(limits, {"layer": "limits"})],
    )


if __name__ == "__main__":
    main()
