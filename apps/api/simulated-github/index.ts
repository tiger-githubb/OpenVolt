import { type Context, Hono } from "hono";
import { html } from "hono/html";
import * as z from "zod/mini";

/**
 * Un GitHub fictif, pour essayer la connexion sans compte OAuth et pour les
 * tests. Il n'est jamais déployé et ne protège rien.
 */
const github = new Hono();

/** Trop grands pour appartenir à un vrai compte. */
const FICTIONAL_MAINTAINER_ID = 999_999_999_999;
const FICTIONAL_STRANGER_ID = 999_999_999_998;

/** Tout est écrit dans le code et le jeton : rien n'est gardé en mémoire. */
const grantSchema = z.object({
  githubId: z.int(),
  clientId: z.string(),
  redirectUri: z.string(),
  codeChallenge: z.string(),
});

const authorizeSchema = z.object({
  client_id: z.string(),
  redirect_uri: z.url(),
  state: z.string(),
  code_challenge: z.string().check(z.length(43)),
  code_challenge_method: z.literal("S256"),
});

const exchangeSchema = z.object({
  client_id: z.string(),
  client_secret: z.string().check(z.minLength(1)),
  code: z.string(),
  redirect_uri: z.string(),
  code_verifier: z.string(),
});

async function hashVerifier(verifier: string) {
  const bytes = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

function readGrant(code: string) {
  try {
    return grantSchema.parse(JSON.parse(atob(code)));
  } catch {
    return undefined;
  }
}

github.get("/login/oauth/authorize", (c) => {
  const query = authorizeSchema.safeParse(c.req.query());
  if (!query.success) {
    return c.text("Demande de connexion invalide", 400);
  }
  const { client_id, redirect_uri, state, code_challenge } = query.data;
  const buildReturn = (values: Record<string, string>) => {
    const url = new URL(redirect_uri);
    url.search = new URLSearchParams({ ...values, state }).toString();
    return url.href;
  };
  const buildAccept = (githubId: number) =>
    buildReturn({
      code: btoa(
        JSON.stringify({
          githubId,
          clientId: client_id,
          redirectUri: redirect_uri,
          codeChallenge: code_challenge,
        }),
      ),
    });

  return c.html(
    html`<!doctype html>
      <html lang="fr">
        <meta name="viewport" content="width=device-width" />
        <title>GitHub simulé</title>
        <h1>GitHub simulé</h1>
        <p>Cette page remplace GitHub pendant le développement.</p>
        <ul>
          <li>
            <a href="${buildAccept(FICTIONAL_MAINTAINER_ID)}"
              >Mainteneur fictif</a
            >
          </li>
          <li>
            <a href="${buildAccept(FICTIONAL_STRANGER_ID)}">Autre personne</a>
          </li>
          <li>
            <a href="${buildReturn({ error: "access_denied" })}">Annuler</a>
          </li>
        </ul>
      </html>`,
  );
});

// Comme GitHub, un refus répond 200 avec une erreur dans le contenu.
const refuseExchange = (c: Context) =>
  c.json({ error: "bad_verification_code" });

github.post("/login/oauth/access_token", async (c) => {
  const body = exchangeSchema.safeParse(await c.req.parseBody());
  if (!body.success) {
    return refuseExchange(c);
  }
  const { client_id, code, redirect_uri, code_verifier } = body.data;
  const grant = readGrant(code);
  const isValid =
    grant?.clientId === client_id &&
    grant.redirectUri === redirect_uri &&
    grant.codeChallenge === (await hashVerifier(code_verifier));
  return isValid
    ? c.json({
        access_token: `jeton-fictif-${grant.githubId}`,
        token_type: "bearer",
        scope: "",
      })
    : refuseExchange(c);
});

github.get("/user", (c) => {
  const token = /^Bearer jeton-fictif-(\d+)$/.exec(
    c.req.header("authorization") ?? "",
  );
  // GitHub refuse les requêtes qui ne se présentent pas.
  if (!token || !c.req.header("user-agent")) {
    return c.json({ message: "Bad credentials" }, 401);
  }
  return c.json({ id: Number(token[1]), login: "compte-fictif" });
});

export default github;
