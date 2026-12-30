import {
  OPENING_REFUSALS,
  REPORT_REFUSALS,
  zoneStatusListSchema,
} from "@openvolt/core/api";
import { Validator } from "@seriousme/openapi-schema-validator";
import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import * as z from "zod/mini";

const documentSchema = z.object({
  openapi: z.string(),
  paths: z.record(z.string(), z.record(z.string(), z.unknown())),
  components: z.object({
    schemas: z.record(
      z.string(),
      z.object({ required: z.optional(z.array(z.string())) }),
    ),
  }),
});

async function readDocument() {
  const response = await exports.default.fetch(
    "https://ezo.test/v1/openapi.json",
  );
  return z.looseObject({}).parse(await response.json());
}

describe("GET /v1/openapi.json", () => {
  it("est un document OpenAPI 3.1 valide", async () => {
    const result = await new Validator().validate(await readDocument());

    expect(result).toMatchObject({ valid: true });
  });

  it("décrit les routes avec les schémas partagés", async () => {
    const document = documentSchema.parse(await readDocument());

    expect(document.openapi).toMatch(/^3\.1\./);
    expect(Object.keys(document.paths)).toEqual([
      "/health",
      "/v1/zones",
      "/v1/zones/status",
      "/v1/reports",
      "/v1/opening-requests",
      "/v1/auth/github",
      "/v1/auth/github/callback",
      "/v1/auth/logout",
      "/v1/admin/reports",
      "/v1/admin/reports/{id}/visibility",
      "/v1/admin/suspension",
      "/v1/admin/zones/status",
    ]);
    expect(document.components.schemas.ZoneStatusList?.required).toEqual(
      Object.keys(zoneStatusListSchema.shape),
    );
  });

  it.each([
    ["d'un signalement", "/v1/reports", REPORT_REFUSALS],
    ["d'une demande d'ouverture", "/v1/opening-requests", OPENING_REFUSALS],
  ])("annonce chaque refus %s", async (_, path, refusals) => {
    const document = documentSchema.parse(await readDocument());
    const description = JSON.stringify(document.paths[path]);

    for (const code of refusals) {
      expect(description).toContain(code);
    }
  });
});
