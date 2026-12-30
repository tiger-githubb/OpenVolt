import { type Zone, zones } from "@openvolt/core/zones";

/** Ne garde que les lettres et les chiffres, sans accent ni majuscule. */
function simplify(text: string) {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replaceAll(/[^a-z\d]/g, "");
}

// Sanguéra et Zanguéra désignent souvent le même endroit : chercher l'un
// montre aussi l'autre.
function mergeSimilarSounds(simplified: string) {
  return simplified.replaceAll("z", "s");
}

const entries = zones.map((zone) => ({
  zone,
  name: simplify(zone.name),
  // Seule la ville de Lomé vient d'OpenStreetMap.
  places: [zone.prefecture, zone.source === "openstreetmap" ? "Lomé" : ""].map(
    simplify,
  ),
}));

type Entry = (typeof entries)[number];

/** Du nom le plus proche au plus éloigné. */
const MATCHES: ((entry: Entry, query: string) => boolean)[] = [
  ({ name }, query) => name.startsWith(query),
  ({ name }, query) =>
    mergeSimilarSounds(name).startsWith(mergeSimilarSounds(query)),
  ({ name }, query) =>
    mergeSimilarSounds(name).includes(mergeSimilarSounds(query)),
  ({ places }, query) => places.some((place) => place.startsWith(query)),
];

/** Les zones qui répondent à la recherche, ou `undefined` si elle est vide. */
export function searchZones(text: string): Zone[] | undefined {
  const query = simplify(text);
  if (query === "") {
    return undefined;
  }
  const found = MATCHES.flatMap((matches) =>
    entries.filter((entry) => matches(entry, query)),
  );
  return [...new Set(found.map(({ zone }) => zone))];
}
