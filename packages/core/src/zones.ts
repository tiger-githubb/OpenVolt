import * as z from "zod/mini";

import zoneList from "./zones.json" with { type: "json" };

export const zoneSchema = z.object({
  /** Définitif, sans lien avec le nom : il sert aux liens et à l'historique. */
  id: z.string().check(z.regex(/^[zp]\d+$/)),
  /** Une préfecture réunit ce qui n'est pas encore ouvert plus finement. */
  kind: z.enum(["local", "prefecture"]),
  name: z.string().check(z.minLength(1)),
  prefecture: z.string().check(z.minLength(1)),
  /** Origine du contour. « provisional » : ses limites sont à vérifier. */
  source: z.enum(["openstreetmap", "hdx", "provisional"]),
  /** Au moins 10 km² : une coupure peut n'en toucher qu'une partie. */
  isExtended: z.boolean(),
});

export type Zone = z.infer<typeof zoneSchema>;

export const zones: readonly Zone[] = z.array(zoneSchema).parse(zoneList);
