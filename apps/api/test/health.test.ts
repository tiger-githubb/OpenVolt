import { describe, expect, it } from "vitest";

import app from "../src/index";

describe("API", () => {
  it("indique que le service répond", async () => {
    const response = await app.request("/health", {}, {});

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", version: "dev" });
  });

  it("expose la version déployée", async () => {
    const response = await app.request("/health", {}, { VERSION: "abc123" });

    expect(await response.json()).toEqual({ status: "ok", version: "abc123" });
  });

  it("renvoie une erreur JSON pour une route inconnue", async () => {
    const response = await app.request("/inconnue", {}, {});

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "not_found", message: "Route introuvable" },
    });
  });
});
