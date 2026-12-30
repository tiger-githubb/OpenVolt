import type { Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";

const SHORTEST_SECRET_LENGTH = 32;

type SignedCookie<Content> = {
  name: string;
  lifetimeSeconds: number;
  content: z.ZodMiniType<Content>;
};

type AppContext = Context<{ Bindings: Bindings }>;

/** Un secret absent ou trop court ne signe rien : personne ne se connecte. */
export function findSessionSecret({ SESSION_SECRET }: Bindings) {
  return SESSION_SECRET && SESSION_SECRET.length >= SHORTEST_SECRET_LENGTH
    ? SESSION_SECRET
    : undefined;
}

/**
 * Un cookie `__Host-` signé. Hono signe aussi son nom : un cookie ne peut pas
 * servir à la place d'un autre. L'expiration est dans la partie signée, car le
 * navigateur peut ignorer celle du cookie.
 */
export function createSignedCookie<Content>(cookie: SignedCookie<Content>) {
  const { name, lifetimeSeconds } = cookie;
  const signedSchema = z.object({
    expiresAt: z.number(),
    content: cookie.content,
  });

  return {
    async write(c: AppContext, secret: string, content: Content) {
      const expiresAt = Date.now() + lifetimeSeconds * 1000;
      await setSignedCookie(
        c,
        name,
        JSON.stringify({ expiresAt, content }),
        secret,
        {
          prefix: "host",
          httpOnly: true,
          secure: true,
          // « Strict » bloquerait le cookie au retour de GitHub.
          sameSite: "Lax",
          maxAge: lifetimeSeconds,
        },
      );
    },

    /** Le contenu, ou `undefined` si le cookie manque, a expiré ou est faux. */
    async read(c: AppContext): Promise<Content | undefined> {
      const secret = findSessionSecret(c.env);
      const text = secret && (await getSignedCookie(c, secret, name, "host"));
      if (!text) {
        return undefined;
      }
      // Un cookie signé par une ancienne version peut avoir un autre contenu.
      const signed = signedSchema.safeParse(JSON.parse(text));
      return signed.success && signed.data.expiresAt > Date.now()
        ? signed.data.content
        : undefined;
    },

    clear(c: AppContext) {
      deleteCookie(c, name, { prefix: "host" });
    },
  };
}
