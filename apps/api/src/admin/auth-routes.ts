import type { SignInProblem } from "@openvolt/core/admin";
import { type Context, Hono } from "hono";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";
import {
  buildAuthorizeUrl,
  createRandomText,
  findGithubClient,
  readGithubId,
} from "./github";
import {
  forbidStorage,
  isMaintainer,
  requireSameSite,
  sessionCookie,
} from "./session";
import { createSignedCookie, findSessionSecret } from "./signed-cookie";

const DASHBOARD_PATH = "/tableau-de-bord";
/** GitHub ne garde pas son code plus longtemps. */
const SIGN_IN_LIFETIME_SECONDS = 10 * 60;

/** Lie la demande à ce navigateur. Effacé dès le retour de GitHub. */
const signInCookie = createSignedCookie({
  name: "ezo-sign-in",
  lifetimeSeconds: SIGN_IN_LIFETIME_SECONDS,
  content: z.object({ state: z.string(), codeVerifier: z.string() }),
});

const callbackSchema = z.object({
  code: z.string().check(z.minLength(1)),
  state: z.string(),
});

/** L'explication est après le `#` : elle n'est pas renvoyée au serveur. */
const returnWithProblem = (c: Context, problem: SignInProblem) =>
  c.redirect(`${DASHBOARD_PATH}#${problem}`);

export const authRoutes = new Hono<{ Bindings: Bindings }>();

authRoutes.use(forbidStorage);

authRoutes.get("/github", async (c) => {
  const client = findGithubClient(c);
  const secret = findSessionSecret(c.env);
  if (!client || !secret) {
    return returnWithProblem(c, "unavailable");
  }
  const pending = {
    state: createRandomText(),
    codeVerifier: createRandomText(),
  };
  await signInCookie.write(c, secret, pending);
  return c.redirect(await buildAuthorizeUrl(client, pending));
});

authRoutes.get("/github/callback", async (c) => {
  const client = findGithubClient(c);
  const secret = findSessionSecret(c.env);
  if (!client || !secret) {
    return returnWithProblem(c, "unavailable");
  }
  const pending = await signInCookie.read(c);
  signInCookie.clear(c);

  const query = callbackSchema.safeParse(c.req.query());
  if (!pending || !query.success || query.data.state !== pending.state) {
    return returnWithProblem(c, "failed");
  }

  const githubId = await readGithubId(client, {
    code: query.data.code,
    codeVerifier: pending.codeVerifier,
    // Une erreur de GitHub peut contenir des données : ne pas la journaliser.
  }).catch(() => undefined);
  if (githubId === undefined) {
    return returnWithProblem(c, "failed");
  }
  if (!isMaintainer(c.env, githubId)) {
    sessionCookie.clear(c);
    return returnWithProblem(c, "refused");
  }
  await sessionCookie.write(c, secret, { githubId });
  return c.redirect(DASHBOARD_PATH);
});

authRoutes.post("/logout", requireSameSite, (c) => {
  sessionCookie.clear(c);
  return c.body(null, 204);
});
