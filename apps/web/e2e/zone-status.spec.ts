import { expect, type Page, type Route } from "@playwright/test";

import {
  minutesAgo,
  openWithHomeZone,
  type SimulatedStatuses,
  simulateStatuses,
  test,
} from "./simulated-api";
import { touchZone } from "./touch-zone";

const BE_KPOTA = "z044";

const OUTAGE_LIKELY = {
  state: "outage_likely",
  shade: 1,
  outage: { count: 4, lastObservedAt: minutesAgo(6) },
  lastReport: { answer: "outage", observedAt: minutesAgo(6) },
} as const;

/** Le panneau, sans la légende, qui nomme aussi chaque état. */
const findPanel = (page: Page) => page.getByRole("article");

const findZone = (page: Page, id: string) =>
  page.locator(`[data-zone-id="${id}"]`);

test("on lit l'état de sa zone, le nombre de réponses et leur ancienneté", async ({
  page,
}) => {
  await simulateStatuses(page, { [BE_KPOTA]: OUTAGE_LIKELY });
  await openWithHomeZone(page, BE_KPOTA);

  const panel = findPanel(page);
  await expect(panel.getByRole("heading", { name: "Bè-Kpota" })).toBeVisible();
  await expect(panel.getByText("Coupure probable")).toBeVisible();
  await expect(
    panel.getByText("4 réponses, la dernière il y a 6 min"),
  ).toBeVisible();
  await expect(panel.getByText(/contraire|partielle|retour/i)).toHaveCount(0);
});

for (const [name, status, lines] of [
  [
    "une seule réponse",
    {
      state: "outage_unconfirmed",
      shade: 1,
      outage: { count: 1, lastObservedAt: minutesAgo(0) },
    },
    ["Coupure à confirmer", "1 réponse, à l’instant"],
  ],
  [
    "un retour à confirmer",
    {
      ...OUTAGE_LIKELY,
      isReturnToConfirm: true,
      power: { count: 1, lastObservedAt: minutesAgo(3) },
    },
    [
      "Coupure probable",
      "4 réponses, la dernière il y a 6 min",
      "Retour de l’électricité à confirmer",
      "1 réponse contraire indique du courant, il y a 3 min",
    ],
  ],
  [
    "une coupure partielle",
    {
      ...OUTAGE_LIKELY,
      isPartial: true,
      power: { count: 3, lastObservedAt: minutesAgo(5) },
    },
    [
      "Coupure probable, partielle",
      "3 réponses contraires indiquent du courant, la dernière il y a 5 min",
    ],
  ],
  [
    "du courant malgré une absence ancienne",
    {
      state: "power_available",
      shade: 2,
      power: { count: 6, lastObservedAt: minutesAgo(9) },
      outage: { count: 1, lastObservedAt: minutesAgo(70) },
    },
    [
      "Électricité disponible",
      "6 réponses, la dernière il y a 9 min",
      "1 réponse contraire signale une absence de courant, il y a 1 h 10",
    ],
  ],
  [
    "du courant à confirmer",
    {
      state: "power_unconfirmed",
      shade: 2,
      power: { count: 2, lastObservedAt: minutesAgo(60) },
    },
    ["Électricité à confirmer", "2 réponses, la dernière il y a 1 h"],
  ],
  [
    "aucun participant",
    {},
    [
      "Aucune information",
      "Pas encore de participants ici",
      "On ne sait pas s’il y a du courant.",
    ],
  ],
  [
    "aucune réponse récente",
    { lastReport: { answer: "outage", observedAt: minutesAgo(300) } },
    [
      "Aucune information",
      "Pas d’information récente",
      "Dernière réponse : pas de courant, il y a 5 h",
      "On ne sait pas s’il y a du courant.",
    ],
  ],
  [
    "une dernière réponse de plusieurs jours",
    { lastReport: { answer: "power", observedAt: minutesAgo(3 * 24 * 60) } },
    ["Dernière réponse : courant disponible, il y a 3 jours"],
  ],
] as const) {
  test(`la fiche explique ${name}`, async ({ page }) => {
    await simulateStatuses(page, { [BE_KPOTA]: status });
    await openWithHomeZone(page, BE_KPOTA);

    for (const line of lines) {
      await expect(
        findPanel(page).getByText(line, { exact: true }),
      ).toBeVisible();
    }
  });
}

test("l'ancienneté avance pendant la visite, sans l'horloge du téléphone", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2020-01-01T00:00:00Z") });
  await simulateStatuses(page, { [BE_KPOTA]: OUTAGE_LIKELY });
  await openWithHomeZone(page, BE_KPOTA);
  await expect(findPanel(page).getByText(/il y a 6\smin/)).toBeVisible();

  // Sans mise à jour, seule l'heure de la page fait avancer l'ancienneté.
  await page.route("**/v1/zones/status", (route) => route.abort());
  // L'heure affichée est relue toutes les 15 secondes.
  await page.clock.runFor("05:15");
  await expect(findPanel(page).getByText(/il y a 11\smin/)).toBeVisible();
});

test("la fiche prévient d'une zone étendue ou aux limites provisoires", async ({
  page,
}) => {
  const extended =
    "Zone étendue : une coupure peut n’en toucher qu’une partie.";
  const provisional = "Les limites de cette zone sont provisoires.";
  await openWithHomeZone(page, "z083");
  await expect(findPanel(page).getByText(extended)).toBeVisible();
  await expect(findPanel(page).getByText(provisional)).toBeVisible();

  await page.evaluate(() => {
    localStorage.setItem("ezo.home-zone", "z044");
    dispatchEvent(new StorageEvent("storage"));
  });
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  await expect(findPanel(page).getByText(extended)).toHaveCount(0);
  await expect(findPanel(page).getByText(provisional)).toHaveCount(0);
});

async function readFill(page: Page, id: string) {
  return findZone(page, id).evaluate((zone) => getComputedStyle(zone).fill);
}

test("chaque état et chaque nuance a sa couleur sur la carte", async ({
  page,
}) => {
  const silent = { count: 0, lastObservedAt: null };
  const shown = [
    ["outage_unconfirmed", 1, 1],
    ["outage_unconfirmed", 2, 2],
    ["outage_likely", 1, 3],
    ["outage_likely", 2, 5],
    ["outage_likely", 3, 10],
    ["power_unconfirmed", 1, 1],
    ["power_unconfirmed", 2, 2],
    ["power_available", 1, 3],
    ["power_available", 2, 6],
    ["no_information", null, 0],
  ] as const;
  const described: SimulatedStatuses = {};
  shown.forEach(([state, shade, count], index) => {
    const group = { count, lastObservedAt: minutesAgo(5) };
    described[`z0${index + 10}`] = {
      state,
      shade,
      outage: state.startsWith("outage") ? group : silent,
      power: state.startsWith("power") ? group : silent,
    };
  });
  await simulateStatuses(page, described, { lockedIds: ["z001"] });
  await openWithHomeZone(page, BE_KPOTA);
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();

  const fills = await Promise.all(
    Object.keys(described).map((id) => readFill(page, id)),
  );
  expect(new Set(fills).size).toBe(shown.length);
  // Une zone verrouillée ressemble à une préfecture, pas à une zone muette.
  expect(await readFill(page, "z001")).toBe(await readFill(page, "p12"));
  expect(fills).not.toContain(await readFill(page, "z001"));
});

test("la légende nomme chaque couleur", async ({ page }) => {
  await openWithHomeZone(page, BE_KPOTA);
  await page.getByText("Comprendre les couleurs").click();

  await expect(page.getByRole("list", { name: "Légende" })).toHaveText(
    [
      "Coupure à confirmer",
      "Coupure probable",
      "Électricité à confirmer",
      "Électricité disponible",
      "Aucune information",
      "Pas encore ouvert",
      "Limites provisoires, à vérifier",
    ].join(""),
  );
});

test("une zone verrouillée par les mainteneurs n'affiche aucun état", async ({
  page,
}) => {
  await simulateStatuses(page, {}, { lockedIds: [BE_KPOTA] });
  await openWithHomeZone(page, BE_KPOTA);

  await expect(findPanel(page).getByText("Pas encore ouvert")).toBeVisible();
  await expect(findPanel(page).getByText("Aucune information")).toHaveCount(0);
});

test("toucher une autre zone ouvre sa fiche, puis on revient à la sienne", async ({
  page,
  hasTouch,
}) => {
  await simulateStatuses(page, {
    z043: {
      state: "power_available",
      shade: 1,
      power: { count: 3, lastObservedAt: minutesAgo(8) },
    },
  });
  await openWithHomeZone(page, "z063");
  const panel = findPanel(page);
  await expect(panel.getByText("Aucune information")).toBeVisible();

  await touchZone(page, { id: "z043", hasTouch });

  await expect(
    panel.getByRole("heading", { name: "Tokoin-Aéroport" }),
  ).toBeVisible();
  await expect(panel.getByText("Autre zone", { exact: true })).toBeVisible();
  // Consulter une autre zone ne change pas la sienne.
  await expect(
    page.getByRole("img", { name: "Ma zone : Hédzranawoé" }),
  ).toBeAttached();

  await panel.getByRole("button", { name: "Revenir à Ma zone" }).click();
  await expect(
    panel.getByRole("heading", { name: "Hédzranawoé" }),
  ).toBeVisible();
  await expect(panel.getByText("Autre zone", { exact: true })).toHaveCount(0);
});

for (const [name, answer] of [
  ["ne répond pas", () => new Promise<void>(() => undefined)],
  ["échoue", (route: Route) => route.abort()],
] as const) {
  test(`une préfecture verrouillée reste « Pas encore ouvert » quand l'API ${name}`, async ({
    page,
  }) => {
    await page.route("**/v1/zones/status", answer);
    await openWithHomeZone(page, "p12");

    await expect(findPanel(page).getByText("Pas encore ouvert")).toBeVisible();
    await expect(findPanel(page).getByText(/Chargement/)).toHaveCount(0);
  });
}

test("le chargement est annoncé, sans laisser croire qu'il y a du courant", async ({
  page,
}) => {
  const { promise: answer, resolve: sendAnswer } =
    Promise.withResolvers<undefined>();
  await page.route("**/v1/zones/status", async (route) => {
    await answer;
    await route.fallback();
  });
  await openWithHomeZone(page, BE_KPOTA);

  const loading = findPanel(page).getByText("Chargement de l’état des zones…");
  await expect(loading).toBeVisible();
  // Mouvements réduits : l'icône ne tourne pas.
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  sendAnswer(undefined);
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  await expect(loading).toHaveCount(0);
});

for (const [name, response] of [
  ["une erreur du service", { status: 500, json: { error: {} } }],
  ["une réponse illisible", { status: 200, json: { zones: "?" } }],
] as const) {
  test(`${name} est expliquée et peut être retentée`, async ({ page }) => {
    let isFailing = true;
    await page.route("**/v1/zones/status", (route) =>
      isFailing ? route.fulfill(response) : route.fallback(),
    );
    await openWithHomeZone(page, BE_KPOTA);

    const panel = findPanel(page);
    await expect(panel.getByRole("alert")).toContainText(
      "L’état des zones n’a pas pu être chargé",
    );
    await expect(panel.getByText("Aucune information")).toHaveCount(0);

    isFailing = false;
    await panel.getByRole("button", { name: "Réessayer" }).click();
    await expect(panel.getByText("Aucune information")).toBeVisible();
  });
}
