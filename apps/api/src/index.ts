import {
  type OpeningReceipt,
  type OpeningRefusal,
  openingRequestSchema,
  type ReportReceipt,
  type ReportRefusal,
  reportSubmissionSchema,
} from "@openvolt/core/api";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

import { adminRoutes } from "./admin/admin-routes";
import { authRoutes } from "./admin/auth-routes";
import type { Bindings } from "./bindings";
import { describeApi } from "./openapi";
import {
  OPENING_REFUSAL_ANSWERS,
  receiveOpeningRequest,
} from "./opening-requests";
import { receiveReport, REFUSALS } from "./reports";
import {
  type CalculatedStatuses,
  calculateZoneStatuses,
  stampSending,
} from "./zone-statuses";
import { listZones } from "./zones";

const STATUS_CACHE_SECONDS = 60;
const LONGEST_BODY_BYTES = 2048;

const app = new Hono<{ Bindings: Bindings }>();

app.get("/health", (c) =>
  c.json({ status: "ok", version: c.env.VERSION ?? "dev" }),
);

app.get("/v1/zones", async (c) => c.json(await listZones(c.env.DB)));

app.get("/v1/zones/status", async (c) => {
  // Sans les paramètres de la requête : ils contourneraient le cache.
  const cacheKey = new URL("/v1/zones/status", c.req.url).href;
  const cached = await caches.default.match(cacheKey);
  // Le navigateur ne garde rien : l'état aurait alors jusqu'à deux minutes.
  c.header("cache-control", "no-store");
  if (cached) {
    return c.json(stampSending(await cached.json<CalculatedStatuses>()));
  }

  const statuses = await calculateZoneStatuses(c.env.DB, new Date());
  const copy = Response.json(statuses, {
    headers: { "cache-control": `max-age=${STATUS_CACHE_SECONDS}` },
  });
  c.executionCtx.waitUntil(caches.default.put(cacheKey, copy));
  return c.json(stampSending(statuses));
});

function refuseReport(c: Context, code: ReportRefusal) {
  const { httpStatus, message } = REFUSALS[code];
  return c.json({ error: { code, message } }, httpStatus);
}

app.post(
  "/v1/reports",
  bodyLimit({
    maxSize: LONGEST_BODY_BYTES,
    onError: (c) => refuseReport(c, "invalid_request"),
  }),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => undefined);
    const submission = reportSubmissionSchema.safeParse(body);
    if (!submission.success) {
      return refuseReport(c, "invalid_request");
    }
    const result = await receiveReport(c.env.DB, submission.data, new Date());
    return "refusal" in result
      ? refuseReport(c, result.refusal)
      : c.json(result satisfies ReportReceipt, 201);
  },
);

function refuseOpening(c: Context, code: OpeningRefusal) {
  const { httpStatus, message } = OPENING_REFUSAL_ANSWERS[code];
  return c.json({ error: { code, message } }, httpStatus);
}

app.post(
  "/v1/opening-requests",
  bodyLimit({
    maxSize: LONGEST_BODY_BYTES,
    onError: (c) => refuseOpening(c, "invalid_request"),
  }),
  async (c) => {
    const body: unknown = await c.req.json().catch(() => undefined);
    const request = openingRequestSchema.safeParse(body);
    if (!request.success) {
      return refuseOpening(c, "invalid_request");
    }
    const result = await receiveOpeningRequest(
      c.env.DB,
      request.data,
      new Date(),
    );
    return "refusal" in result
      ? refuseOpening(c, result.refusal)
      : c.json(result satisfies OpeningReceipt, 201);
  },
);

app.route("/v1/auth", authRoutes);
app.route("/v1/admin", adminRoutes);

app.get("/v1/openapi.json", (c) => c.json(describeApi()));

app.notFound((c) =>
  c.json({ error: { code: "not_found", message: "Route introuvable" } }, 404),
);

app.onError((error, c) => {
  // Le message peut contenir des données reçues : ne journaliser que le type.
  console.error("Erreur non gérée", error.name);
  return c.json(
    { error: { code: "internal_error", message: "Erreur interne" } },
    500,
  );
});

export default app;
