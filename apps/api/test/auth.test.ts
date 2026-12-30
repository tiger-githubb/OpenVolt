import { errorSchema } from "@openvolt/core/api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  acceptOnGithub,
  type Browser,
  CONFIGURATION,
  openBrowser,
  ORIGIN,
  readRedirect,
  signIn,
  simulateGithub,
  startSignIn,
} from "./sign-in";

const REPORTS_PATH = "/v1/admin/reports";
const SESSION_COOKIE = "__Host-ezo-session";
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

let githubRequests: Request[] = [];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-06-01T12:00:00Z"), toFake: ["Date"] });
  githubRequests = simulateGithub();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const advance = (milliseconds: number) =>
  vi.setSystemTime(Date.now() + milliseconds);

async function expectRefusal(
  response: Response,
  [status, code]: readonly [number, string],
) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const { error } = errorSchema.parse(await response.json());
  expect(error.code).toBe(code);
}

const UNAUTHORIZED = [401, "unauthorized"] as const;
const FORBIDDEN = [403, "forbidden"] as const;

async function expectAccess(browser: Browser) {
  expect((await browser.visit(REPORTS_PATH)).status).toBe(200);
}

function findCookie(response: Response, name: string) {
  return response.headers.getSetCookie().find((line) => line.startsWith(name));
}

describe("connexion par GitHub", () => {
  it("demande à GitHub une connexion liée au navigateur, sans aucun droit", async () => {
    const browser = openBrowser();
    const response = await browser.visit("/v1/auth/github");
    const url = readRedirect(response);

    expect(url.origin + url.pathname).toBe(
      "https://github.com/login/oauth/authorize",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: "client-fictif",
      redirect_uri: `${ORIGIN}/v1/auth/github/callback`,
      state: expect.stringMatching(/^[\w-]{43}$/) as unknown,
      code_challenge: expect.stringMatching(/^[\w-]{43}$/) as unknown,
      code_challenge_method: "S256",
      allow_signup: "false",
      prompt: "select_account",
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(findCookie(response, "__Host-ezo-sign-in")).toMatch(
      /; Max-Age=600; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("ouvre une session de 7 jours à un mainteneur, puis revient au tableau de bord", async () => {
    const browser = openBrowser();
    const response = await signIn(browser);

    expect(response.headers.get("location")).toBe("/tableau-de-bord");
    expect(findCookie(response, SESSION_COOKIE)).toMatch(
      /; Max-Age=604800; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
    await expectAccess(browser);
  });

  it("jette le jeton de GitHub après avoir lu l'identifiant", async () => {
    const logs = [
      vi.spyOn(console, "error"),
      vi.spyOn(console, "warn"),
      vi.spyOn(console, "log"),
    ];
    const response = await signIn(openBrowser());

    expect(githubRequests.map(({ url }) => url)).toEqual([
      "https://github.com/login/oauth/access_token",
      "https://api.github.com/user",
    ]);
    const sent = decodeURIComponent(
      JSON.stringify([...response.headers]) + (await response.text()),
    );
    expect(sent).not.toContain("jeton-fictif");
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
    }
  });

  it("refuse une personne absente de la liste, et ferme la session précédente", async () => {
    const browser = openBrowser();
    await signIn(browser);
    const response = await signIn(browser, 43);

    expect(response.headers.get("location")).toBe("/tableau-de-bord#refused");
    await expectRefusal(await browser.visit(REPORTS_PATH), UNAUTHORIZED);
  });

  it("refuse un retour préparé dans un autre navigateur", async () => {
    const attacker = openBrowser();
    const callback = acceptOnGithub(await startSignIn(attacker), 42);
    const victim = openBrowser();
    await startSignIn(victim);

    for (const browser of [victim, openBrowser()]) {
      const response = await browser.visit(callback);
      expect(response.headers.get("location")).toBe("/tableau-de-bord#failed");
      expect(browser.cookies.has(SESSION_COOKIE)).toBe(false);
    }
    expect(githubRequests).toEqual([]);
  });

  it("n'accepte un retour qu'une fois, et pendant 10 minutes", async () => {
    const browser = openBrowser();
    const callback = acceptOnGithub(await startSignIn(browser), 42);
    await browser.visit(callback);
    const repeated = await browser.visit(callback);
    expect(repeated.headers.get("location")).toBe("/tableau-de-bord#failed");

    const slowBrowser = openBrowser();
    const lateCallback = acceptOnGithub(await startSignIn(slowBrowser), 42);
    advance(10 * 60 * 1000);
    const late = await slowBrowser.visit(lateCallback);
    expect(late.headers.get("location")).toBe("/tableau-de-bord#failed");
    expect(slowBrowser.cookies.size).toBe(0);
  });

  it("explique une annulation ou une panne de GitHub, sans session", async () => {
    const cancelled = openBrowser();
    const state = (await startSignIn(cancelled)).searchParams.get("state");
    const callback = `/v1/auth/github/callback?error=access_denied&state=${state}`;
    const response = await cancelled.visit(callback);
    expect(response.headers.get("location")).toBe("/tableau-de-bord#failed");

    const failures = [
      () => Promise.reject(new TypeError("réseau coupé")),
      () => Promise.resolve(new Response("panne", { status: 502 })),
      () => Promise.resolve(Response.json({ error: "bad_verification_code" })),
      () => Promise.resolve(Response.json({ access_token: "a", id: "42" })),
    ];
    for (const failure of failures) {
      vi.mocked(fetch).mockImplementation(failure);
      const browser = openBrowser();
      const failed = await signIn(browser);
      expect(failed.headers.get("location")).toBe("/tableau-de-bord#failed");
      expect(browser.cookies.size).toBe(0);
    }
  });

  it("ne redirige jamais vers une adresse reçue", async () => {
    const browser = openBrowser();
    const elsewhere = encodeURIComponent("https://pirate.test");
    const start = await browser.visit(
      `/v1/auth/github?redirect_uri=${elsewhere}&next=${elsewhere}`,
    );
    expect(start.headers.get("location")).not.toContain("pirate.test");

    const callback = acceptOnGithub(readRedirect(start), 42);
    const end = await browser.visit(`${callback}&next=${elsewhere}`);
    expect(end.headers.get("location")).toBe("/tableau-de-bord");
  });

  it("n'utilise GitHub simulé que sur cet ordinateur", async () => {
    const configuration = {
      ...CONFIGURATION,
      SIMULATED_GITHUB_ORIGIN: "http://localhost:8789",
    };
    const local = openBrowser({ configuration, origin: "http://localhost" });
    expect((await startSignIn(local)).origin).toBe("http://localhost:8789");

    const online = openBrowser({ configuration });
    expect((await startSignIn(online)).origin).toBe("https://github.com");

    const elsewhere = openBrowser({
      configuration: {
        ...configuration,
        SIMULATED_GITHUB_ORIGIN: "http://localhost:1@pirate.test",
      },
      origin: "http://localhost",
    });
    expect((await startSignIn(elsewhere)).origin).toBe("https://github.com");
  });
});

describe("session", () => {
  it("est exigée par toutes les adresses du tableau de bord", async () => {
    for (const path of [
      REPORTS_PATH,
      "/v1/admin/zones/status",
      "/v1/admin/inconnue",
    ]) {
      await expectRefusal(await openBrowser().visit(path), UNAUTHORIZED);
    }
  });

  it("expire après 7 jours, même si le navigateur garde le cookie", async () => {
    const browser = openBrowser();
    await signIn(browser);

    advance(7 * DAY_MILLISECONDS - 1000);
    await expectAccess(browser);
    advance(1000);
    await expectRefusal(await browser.visit(REPORTS_PATH), UNAUTHORIZED);
  });

  it("refuse un cookie modifié, d'un autre usage ou signé par un autre secret", async () => {
    const browser = openBrowser();
    await startSignIn(browser);
    const signInCookie = browser.cookies.get("__Host-ezo-sign-in") ?? "";
    await signIn(browser, 41);
    const session = browser.cookies.get(SESSION_COOKIE) ?? "";
    expect(decodeURIComponent(session)).toContain("41");

    const forged = [
      session.replace("41", "42"),
      session.slice(0, -8),
      session.slice(0, session.lastIndexOf(".")),
      signInCookie,
      "",
      "null",
    ];
    for (const value of forged) {
      browser.cookies.set(SESSION_COOKIE, value);
      await expectRefusal(await browser.visit(REPORTS_PATH), UNAUTHORIZED);
    }

    browser.cookies.set(SESSION_COOKIE, session);
    await expectAccess(browser);
    const response = await browser.visit(
      REPORTS_PATH,
      {},
      { ...CONFIGURATION, SESSION_SECRET: "un-autre-secret-fictif-assez-long" },
    );
    await expectRefusal(response, UNAUTHORIZED);
  });

  it("perd son accès dès que la personne quitte la liste", async () => {
    const browser = openBrowser();
    await signIn(browser);
    const readWith = (MAINTAINER_GITHUB_IDS: string | undefined) =>
      browser.visit(
        REPORTS_PATH,
        {},
        { ...CONFIGURATION, MAINTAINER_GITHUB_IDS },
      );

    // « 142 » et « 4 » ressemblent à 42, sans lui donner accès.
    for (const list of ["41", "142,4", "", " , ", "4 2", "*", undefined]) {
      await expectRefusal(await readWith(list), FORBIDDEN);
    }
    expect((await readWith("42")).status).toBe(200);
  });

  it("est impossible tant que la configuration est absente ou trop faible", async () => {
    for (const missing of [
      { GITHUB_CLIENT_ID: undefined },
      { GITHUB_CLIENT_SECRET: "" },
      { SESSION_SECRET: undefined },
      { SESSION_SECRET: "trop-court" },
    ]) {
      const browser = openBrowser({
        configuration: { ...CONFIGURATION, ...missing },
      });
      const start = await browser.visit("/v1/auth/github");
      expect(start.headers.get("location")).toBe(
        "/tableau-de-bord#unavailable",
      );
      const callback = await browser.visit(
        "/v1/auth/github/callback?code=a&state=b",
      );
      expect(callback.headers.get("location")).toBe(
        "/tableau-de-bord#unavailable",
      );
      await expectRefusal(await browser.visit(REPORTS_PATH), UNAUTHORIZED);
    }
  });
});

describe("déconnexion", () => {
  const signOut = (browser: Browser, headers: Record<string, string>) =>
    browser.visit("/v1/auth/logout", { method: "POST", headers });

  it("ferme la session", async () => {
    const browser = openBrowser();
    await signIn(browser);
    const response = await signOut(browser, { origin: ORIGIN });

    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expectRefusal(await browser.visit(REPORTS_PATH), UNAUTHORIZED);
  });

  it("refuse une requête venue d'un autre site", async () => {
    const browser = openBrowser();
    await signIn(browser);

    const elsewhere: Record<string, string>[] = [
      { origin: "https://pirate.test" },
      { origin: ORIGIN, "sec-fetch-site": "cross-site" },
      { "sec-fetch-site": "same-site" },
      { origin: "null" },
      {},
    ];
    for (const headers of elsewhere) {
      await expectRefusal(await signOut(browser, headers), FORBIDDEN);
    }
    expect((await browser.visit("/v1/auth/logout")).status).toBe(404);
    await expectAccess(browser);
  });
});
