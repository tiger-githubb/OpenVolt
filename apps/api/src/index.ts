import { Hono } from "hono";

type Bindings = {
  // Fourni au déploiement. Absent en local.
  VERSION?: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.get("/health", (c) =>
  c.json({ status: "ok", version: c.env.VERSION ?? "dev" }),
);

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
