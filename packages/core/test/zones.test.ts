import { describe, expect, it } from "vitest";

import { zones } from "../src/zones";

const localZones = zones.filter((zone) => zone.kind === "local");
const prefectures = zones.filter((zone) => zone.kind === "prefecture");

function countBySource(source: string) {
  return localZones.filter((zone) => zone.source === source).length;
}

describe("Liste des zones", () => {
  it("contient les 107 zones de départ et les 37 préfectures restantes", () => {
    expect(localZones).toHaveLength(107);
    expect(prefectures).toHaveLength(37);
  });

  it("indique d'où vient le contour de chaque zone", () => {
    expect(countBySource("openstreetmap")).toBe(69);
    expect(countBySource("hdx")).toBe(8);
    expect(countBySource("provisional")).toBe(30);
    expect(new Set(prefectures.map((zone) => zone.source))).toEqual(
      new Set(["hdx"]),
    );
  });

  it("repère les zones étendues, jamais un quartier de la ville de Lomé", () => {
    const extended = localZones.filter((zone) => zone.isExtended);

    expect(extended).toHaveLength(27);
    expect(extended.map((zone) => zone.name)).toContain("Tsévié");
    expect(extended.map((zone) => zone.source)).not.toContain("openstreetmap");
  });

  it("donne à chaque zone un identifiant et un nom différents", () => {
    expect(new Set(zones.map((zone) => zone.id)).size).toBe(zones.length);
    expect(new Set(zones.map((zone) => zone.name)).size).toBe(zones.length);
  });

  it("garde les identifiants déjà attribués", () => {
    const findName = (id: string) => zones.find((zone) => zone.id === id)?.name;

    expect(findName("z001")).toBe("Adawlato");
    expect(findName("z014")).toBe("Sanguéra (Lomé)");
    expect(findName("z071")).toBe("Amoutivé (périphérie)");
    expect(findName("z107")).toBe("Agovémé");
    expect(findName("p01")).toBe("Blitta");
    expect(findName("p37")).toBe("Oti-Sud");
  });
});
