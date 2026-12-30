import type { ADMIN_REFUSALS } from "@openvolt/core/admin";
import type { Context } from "hono";
import { defineMiddleware } from "hono/handler";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";
import { createSignedCookie } from "./signed-cookie";

const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

/** Seulement l'identifiant : la liste autorisée est relue à chaque appel. */
export const sessionCookie = createSignedCookie({
  name: "ezo-session",
  lifetimeSeconds: SESSION_LIFETIME_SECONDS,
  content: z.object({ githubId: z.int() }),
});

/** Une liste absente, vide ou mal écrite n'autorise personne. */
export function isMaintainer(
  { MAINTAINER_GITHUB_IDS = "" }: Bindings,
  githubId: number,
) {
  return MAINTAINER_GITHUB_IDS.split(",").some(
    (id) => id.trim() === String(githubId),
  );
}

export const ACCESS_REFUSALS = {
  unauthorized: { httpStatus: 401, message: "Connexion nécessaire" },
  forbidden: { httpStatus: 403, message: "Accès refusé" },
} as const satisfies Record<
  (typeof ADMIN_REFUSALS)[number],
  { httpStatus: number; message: string }
>;

function refuseAccess(c: Context, code: keyof typeof ACCESS_REFUSALS) {
  const { httpStatus, message } = ACCESS_REFUSALS[code];
  return c.json({ error: { code, message } }, httpStatus);
}

/** Aucune copie de ces réponses, ni dans le navigateur ni chez Cloudflare. */
export const forbidStorage = defineMiddleware(async (c, next) => {
  c.header("cache-control", "no-store");
  await next();
});

export const requireMaintainer = defineMiddleware<{ Bindings: Bindings }>(
  async (c, next) => {
    const session = await sessionCookie.read(c);
    if (!session) {
      return refuseAccess(c, "unauthorized");
    }
    if (!isMaintainer(c.env, session.githubId)) {
      return refuseAccess(c, "forbidden");
    }
    return next();
  },
);

/**
 * À placer devant chaque action. Les navigateurs indiquent l'origine d'une
 * requête : sans cette indication, elle est refusée.
 */
export const requireSameSite = defineMiddleware(async (c, next) => {
  const fetchSite = c.req.header("sec-fetch-site");
  const isSameOrigin = fetchSite
    ? fetchSite === "same-origin"
    : c.req.header("origin") === new URL(c.req.url).origin;
  return isSameOrigin ? next() : refuseAccess(c, "forbidden");
});
