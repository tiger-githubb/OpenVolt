import { env } from "cloudflare:workers";
import { expect, vi } from "vitest";

import github from "../simulated-github/index";
import type { Bindings } from "../src/bindings";
import app from "../src/index";

export const ORIGIN = "https://ezo.test";

/** Des valeurs fictives, comme celles de la configuration en ligne. */
export const CONFIGURATION: Bindings = {
  DB: env.DB,
  GITHUB_CLIENT_ID: "client-fictif",
  GITHUB_CLIENT_SECRET: "secret-client-fictif",
  SESSION_SECRET: "secret-de-session-fictif-pour-les-tests",
  MAINTAINER_GITHUB_IDS: "41, 42",
};

type BrowserOptions = { configuration?: Bindings; origin?: string };

/** Un navigateur minimal, qui garde les cookies. */
export function openBrowser(options: BrowserOptions = {}) {
  const { configuration = CONFIGURATION, origin = ORIGIN } = options;
  const cookies = new Map<string, string>();

  const visit = async (
    path: string,
    init: RequestInit = {},
    settings: Bindings = configuration,
  ) => {
    const headers = new Headers(init.headers);
    headers.set(
      "cookie",
      [...cookies].map(([name, value]) => `${name}=${value}`).join("; "),
    );
    const request = new Request(new URL(path, origin), {
      redirect: "manual",
      ...init,
      headers,
    });
    const response = await app.fetch(request, settings);
    for (const line of response.headers.getSetCookie()) {
      const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? [];
      if (/max-age=0/i.test(line)) {
        cookies.delete(name);
      } else {
        cookies.set(name, value);
      }
    }
    return response;
  };
  return { cookies, visit };
}

export type Browser = ReturnType<typeof openBrowser>;

/** Remplace le réseau par GitHub simulé. Renvoie les requêtes reçues. */
export function simulateGithub() {
  const requests: Request[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const request = new Request(input, init);
    requests.push(request.clone());
    return github.fetch(request);
  });
  return requests;
}

/** L'adresse vers laquelle la réponse renvoie le navigateur. */
export function readRedirect(response: Response) {
  expect(response.status).toBe(302);
  return new URL(response.headers.get("location") ?? "", ORIGIN);
}

/** Démarre la connexion, et renvoie l'adresse demandée à GitHub. */
export async function startSignIn(browser: Browser) {
  return readRedirect(await browser.visit("/v1/auth/github"));
}

/** Ce que GitHub renvoie quand la personne accepte. */
export function acceptOnGithub(authorizeUrl: URL, githubId: number) {
  const query = authorizeUrl.searchParams;
  const code = btoa(
    JSON.stringify({
      githubId,
      clientId: query.get("client_id"),
      redirectUri: query.get("redirect_uri"),
      codeChallenge: query.get("code_challenge"),
    }),
  );
  const answer = new URLSearchParams({ code, state: query.get("state") ?? "" });
  return `/v1/auth/github/callback?${answer.toString()}`;
}

export async function signIn(browser: Browser, githubId = 42) {
  const authorizeUrl = await startSignIn(browser);
  return browser.visit(acceptOnGithub(authorizeUrl, githubId));
}
