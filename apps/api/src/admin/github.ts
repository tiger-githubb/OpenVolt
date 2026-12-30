import type { Context } from "hono";
import * as z from "zod/mini";

import type { Bindings } from "../bindings";

const GITHUB_TIMEOUT_MILLISECONDS = 10_000;

const accessTokenSchema = z.object({
  access_token: z.string().check(z.minLength(1)),
});
const userSchema = z.object({ id: z.int().check(z.positive()) });

export type GithubClient = {
  clientId: string;
  clientSecret: string;
  webOrigin: string;
  apiOrigin: string;
  /** L'adresse où GitHub renvoie la personne. */
  redirectUri: string;
};

/** GitHub simulé n'est accepté que si l'API tourne aussi sur cet ordinateur. */
function findSimulatedOrigin(c: Context<{ Bindings: Bindings }>) {
  const origin = c.env.SIMULATED_GITHUB_ORIGIN;
  const isLocal = new URL(c.req.url).hostname === "localhost";
  return isLocal && origin && /^http:\/\/localhost:\d+$/.test(origin)
    ? origin
    : undefined;
}

/** `undefined` si l'application OAuth n'est pas configurée. */
export function findGithubClient(
  c: Context<{ Bindings: Bindings }>,
): GithubClient | undefined {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = c.env;
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
    return undefined;
  }
  const simulatedOrigin = findSimulatedOrigin(c);
  return {
    clientId: GITHUB_CLIENT_ID,
    clientSecret: GITHUB_CLIENT_SECRET,
    webOrigin: simulatedOrigin ?? "https://github.com",
    apiOrigin: simulatedOrigin ?? "https://api.github.com",
    redirectUri: new URL("/v1/auth/github/callback", c.req.url).href,
  };
}

function encodeBase64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

/** Impossible à deviner : 32 octets aléatoires. */
export function createRandomText() {
  return encodeBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

type PendingRequest = { state: string; codeVerifier: string };

/** Sans `scope` : l'identifiant est public, aucun droit n'est nécessaire. */
export async function buildAuthorizeUrl(
  client: GithubClient,
  { state, codeVerifier }: PendingRequest,
) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(codeVerifier),
  );
  const url = new URL("/login/oauth/authorize", client.webOrigin);
  url.search = new URLSearchParams({
    client_id: client.clientId,
    redirect_uri: client.redirectUri,
    state,
    code_challenge: encodeBase64Url(new Uint8Array(hash)),
    code_challenge_method: "S256",
    allow_signup: "false",
    // Sinon, une personne refusée ne pourrait pas choisir un autre compte.
    prompt: "select_account",
  }).toString();
  return url.href;
}

async function fetchJson(url: URL, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, {
    ...init,
    // Le secret et le jeton ne doivent pas suivre une redirection.
    redirect: "manual",
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MILLISECONDS),
  });
  if (!response.ok) {
    throw new Error("GitHub a refusé la demande");
  }
  return response.json();
}

/**
 * Échange le code reçu contre l'identifiant numérique de la personne. Le jeton
 * ne sort pas de cette fonction.
 */
export async function readGithubId(
  client: GithubClient,
  { code, codeVerifier }: { code: string; codeVerifier: string },
): Promise<number> {
  const token = accessTokenSchema.parse(
    await fetchJson(new URL("/login/oauth/access_token", client.webOrigin), {
      method: "POST",
      headers: { accept: "application/json" },
      body: new URLSearchParams({
        client_id: client.clientId,
        client_secret: client.clientSecret,
        code,
        redirect_uri: client.redirectUri,
        code_verifier: codeVerifier,
      }),
    }),
  );
  const user = userSchema.parse(
    await fetchJson(new URL("/user", client.apiOrigin), {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token.access_token}`,
        // GitHub refuse une requête sans `User-Agent`.
        "user-agent": "Ezo",
        "x-github-api-version": "2026-03-10",
      },
    }),
  );
  return user.id;
}
