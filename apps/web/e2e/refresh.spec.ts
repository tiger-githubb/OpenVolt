import { expect, type Page, type Route } from "@playwright/test";

import {
  acceptReport,
  buildStatusList,
  minutesAgo,
  minutesLater,
  openWithHomeZone,
  simulateReports,
  test,
} from "./simulated-api";
import { touchZone } from "./touch-zone";

const HOME = "z044";
const OTHER = "z043";

const findPanel = (page: Page) => page.getByRole("article");
const findDataAge = (page: Page) => page.getByText(/Mise à jour/);
const outdated = /Les données ne sont plus à jour/;

const outage = (count: number, lastObservedAt = minutesAgo(0)) =>
  ({
    state: count < 3 ? "outage_unconfirmed" : "outage_likely",
    shade: 1,
    outage: { count, lastObservedAt },
    lastReport: { answer: "outage", observedAt: lastObservedAt },
  }) as const;

const power = (count: number) =>
  ({
    state: count < 3 ? "power_unconfirmed" : "power_available",
    shade: 1,
    power: { count, lastObservedAt: minutesAgo(0) },
    lastReport: { answer: "power", observedAt: minutesAgo(0) },
  }) as const;

type Answer = (route: Route, call: number) => Promise<void>;

/** Un service dont la réponse change pendant la visite, et ses appels reçus. */
async function simulateService(page: Page, answer: Answer) {
  const service = { calls: 0, answer };
  await page.route("**/v1/zones/status", (route) => {
    service.calls += 1;
    return service.answer(route, service.calls);
  });
  return service;
}

const LONGEST_STEP_SECONDS = 10;

/**
 * Avance l'horloge de la page par petits pas, en laissant chaque réponse
 * arriver : les mises à jour suivantes en dépendent.
 */
async function advance(page: Page, seconds: number) {
  const inProgress = new Set<unknown>();
  const add = (request: unknown) => inProgress.add(request);
  const remove = (request: unknown) => inProgress.delete(request);
  page.on("request", add);
  page.on("requestfinished", remove);
  page.on("requestfailed", remove);
  for (let left = seconds; left > 0; left -= LONGEST_STEP_SECONDS) {
    await page.clock.runFor(Math.min(left, LONGEST_STEP_SECONDS) * 1000);
    await expect.poll(() => inProgress.size, { intervals: [20] }).toBe(0);
  }
  page.off("request", add);
  page.off("requestfinished", remove);
  page.off("requestfailed", remove);
}

/** À chaque appel, une réponse de plus : on voit ainsi la mise à jour arriver. */
const countCalls =
  (id: string, describe: typeof outage | typeof power): Answer =>
  (route, call) =>
    route.fulfill({
      json: buildStatusList(
        { [id]: describe(call + 2) },
        { calculatedAt: minutesLater(call - 1) },
      ),
    });

const expectAnswers = (page: Page, count: number) =>
  expect(
    findPanel(page).getByText(new RegExp(String.raw`^${count}\sréponses`)),
  ).toBeVisible();

async function setTabHidden(page: Page, isHidden: boolean) {
  await page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: hidden,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
}

test.beforeEach(async ({ page }) => {
  // L'heure du téléphone est fausse de plusieurs années : elle ne sert à rien.
  await page.clock.install({ time: new Date("2020-01-01T00:00:00Z") });
  // L'horloge simulée ferait expirer une requête pendant un saut dans le temps.
  await page.addInitScript(() => {
    AbortSignal.timeout = () => new AbortController().signal;
    // Le décalage des nouveaux essais vaut alors 10 %, la moitié du maximum.
    Math.random = () => 0.5;
  });
});

for (const [name, describe, seconds] of [
  ["sa zone est coupée, la carte suit toutes les 60 secondes", outage, 60],
  ["sa zone a du courant, la carte suit toutes les 3 minutes", power, 180],
] as const) {
  test(`quand ${name}`, async ({ page }) => {
    const service = await simulateService(page, countCalls(HOME, describe));
    await openWithHomeZone(page, HOME);
    await advance(page, 0.1);
    await expectAnswers(page, 3);

    for (const round of [1, 2]) {
      await advance(page, seconds - 5);
      expect(service.calls).toBe(round);
      await advance(page, 6);
      await expectAnswers(page, round + 3);
      expect(service.calls).toBe(round + 1);
    }
  });
}

test("ouvrir une zone coupée accélère les mises à jour", async ({
  page,
  hasTouch,
}) => {
  const service = await simulateService(page, countCalls(OTHER, outage));
  await openWithHomeZone(page, "z063");
  await advance(page, 1);
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  await advance(page, 70);
  expect(service.calls).toBe(1);

  // La dernière mise à jour a déjà plus d'une minute.
  await touchZone(page, { id: OTHER, hasTouch });
  await expect(
    findPanel(page).getByRole("heading", { name: "Tokoin-Aéroport" }),
  ).toBeVisible();
  await advance(page, 0.1);
  await expectAnswers(page, 4);
  await advance(page, 61);
  await expectAnswers(page, 5);
  expect(service.calls).toBe(3);
});

test("la liste des coupures suit les mises à jour", async ({ page }) => {
  await simulateService(page, (route, call) =>
    route.fulfill({
      json: buildStatusList(
        call === 1
          ? { [HOME]: outage(4) }
          : { [HOME]: power(4), [OTHER]: outage(1) },
        { calculatedAt: minutesLater(call - 1) },
      ),
    }),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await page.getByRole("tab", { name: "En ce moment" }).click();
  const list = page.getByRole("list", { name: "Zones coupées" });
  await expect(list.getByRole("button")).toHaveText([/Bè-Kpota/]);

  await advance(page, 61);
  await expect(list.getByRole("button")).toHaveText([/Tokoin-Aéroport/]);
});

test("rien n'est demandé quand l'onglet est caché, puis la carte rattrape son retard", async ({
  page,
}) => {
  const service = await simulateService(page, countCalls(HOME, outage));
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expectAnswers(page, 3);

  // Un aller-retour rapide ne demande rien de plus.
  await setTabHidden(page, true);
  await advance(page, 10);
  await setTabHidden(page, false);
  await advance(page, 1);
  expect(service.calls).toBe(1);

  await setTabHidden(page, true);
  await advance(page, 1200);
  expect(service.calls).toBe(1);

  await setTabHidden(page, false);
  await advance(page, 0.1);
  await expectAnswers(page, 4);
  expect(service.calls).toBe(2);
});

for (const [name, fail] of [
  ["hors connexion", (route: Route) => route.abort("internetdisconnected")],
  [
    "quand le quota est épuisé",
    (route: Route) =>
      route.fulfill({
        status: 429,
        contentType: "text/html",
        body: "<!doctype html><title>Error 1027</title>",
      }),
  ],
  [
    "quand le service est saturé",
    (route: Route) => route.fulfill({ status: 503, body: "" }),
  ],
] as const) {
  test(`${name}, la carte reste ouverte, date ses données et ralentit`, async ({
    page,
  }) => {
    const service = await simulateService(page, countCalls(HOME, outage));
    await openWithHomeZone(page, HOME);
    await advance(page, 0.1);
    await expectAnswers(page, 3);
    await expect(findDataAge(page)).toHaveText("Mise à jour à l’instant");

    service.answer = fail;
    await advance(page, 61);
    await expect(page.getByText(outdated)).toBeVisible();
    await expect(findDataAge(page)).toContainText(/il y a 1\smin/);
    await expectAnswers(page, 3);
    await expect(page.getByRole("alert")).toHaveCount(0);

    // 2 minutes et 12 secondes, puis 4 minutes et 24 secondes.
    await advance(page, 110);
    expect(service.calls).toBe(2);
    await advance(page, 40);
    await expect.poll(() => service.calls).toBe(3);
    await expect(findDataAge(page)).toContainText(/il y a 3\smin/);
    await advance(page, 225);
    expect(service.calls).toBe(3);

    // Au retour du service, tout redevient normal sans rien toucher.
    service.answer = countCalls(HOME, outage);
    await advance(page, 40);
    await expectAnswers(page, 6);
    await expect(page.getByText(outdated)).toHaveCount(0);
  });
}

test("le ralentissement est plafonné", async ({ page }) => {
  const service = await simulateService(page, (route) => route.abort());
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expect(page.getByRole("alert")).toBeVisible();

  // Au-delà du plafond de 10 minutes et de ses 20 %, il y a toujours un appel.
  for (let round = 1; round <= 5; round += 1) {
    const { calls } = service;
    await advance(page, 721);
    await expect.poll(() => service.calls).toBeGreaterThan(calls);
  }
});

test("le retour du réseau relance aussitôt la mise à jour", async ({
  page,
}) => {
  const service = await simulateService(page, countCalls(HOME, outage));
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expectAnswers(page, 3);
  service.answer = (route) => route.abort();
  await advance(page, 61);
  await expect(page.getByText(outdated)).toBeVisible();

  service.answer = countCalls(HOME, outage);
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await advance(page, 3.1);
  await expectAnswers(page, 5);
  await expect(page.getByText(outdated)).toHaveCount(0);
});

test("un premier chargement raté se répare seul", async ({ page }) => {
  const service = await simulateService(page, (route) => route.abort());
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expect(page.getByRole("alert")).toBeVisible();
  expect(service.calls).toBe(1);

  service.answer = countCalls(HOME, outage);
  await advance(page, 410);
  await expectAnswers(page, 4);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("sans mise à jour, une coupure n'est plus affirmée après 2 heures", async ({
  page,
}) => {
  const service = await simulateService(page, (route) =>
    route.fulfill({
      json: buildStatusList({ [HOME]: outage(4, minutesAgo(30)) }),
    }),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  const panel = findPanel(page);
  const fill = () =>
    page
      .locator(`[data-zone-id="${HOME}"]`)
      .evaluate((zone) => getComputedStyle(zone).fill);
  await expect(panel.getByText("Coupure probable")).toBeVisible();
  const outageFill = await fill();
  service.answer = (route) => route.abort();

  await advance(page, 5340);
  await expect(panel.getByText("Coupure probable")).toBeVisible();
  await advance(page, 120);
  await expect(panel.getByText("Aucune information")).toBeVisible();
  await expect(
    panel.getByText(/Dernière réponse\s: pas de courant, il y a 2\sh/),
  ).toBeVisible();
  expect(await fill()).not.toBe(outageFill);
});

test("un état calculé plus tôt que celui affiché est ignoré", async ({
  page,
}) => {
  const service = await simulateService(page, (route) =>
    route.fulfill({ json: buildStatusList({ [HOME]: outage(5) }) }),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expectAnswers(page, 5);

  // Le cache d'un autre centre Cloudflare, en retard.
  service.answer = (route) =>
    route.fulfill({
      json: buildStatusList(
        { [HOME]: outage(3, minutesAgo(2)) },
        { calculatedAt: minutesAgo(1), sentAt: minutesLater(1) },
      ),
    });
  await advance(page, 61);
  expect(service.calls).toBe(2);
  await expect(findDataAge(page)).toContainText(/il y a 1\smin/);
  await expectAnswers(page, 5);
});

test("l'ancienneté compte le temps passé dans le cache", async ({ page }) => {
  await simulateService(page, (route) =>
    route.fulfill({
      json: buildStatusList(
        { [HOME]: outage(4, minutesAgo(5)) },
        { sentAt: minutesLater(1) },
      ),
    }),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);

  await expect(
    findPanel(page).getByText(/4\sréponses, la dernière il y a 6\smin/),
  ).toBeVisible();
  await expect(findDataAge(page)).toHaveText(/Mise à jour il y a 1\smin/);
});

test("sa réponse survit au cache, même en rechargeant la page", async ({
  page,
}) => {
  // Le cache a été rempli avant la réponse : cette liste l'ignore.
  const service = await simulateService(page, (route) =>
    route.fulfill({
      json: buildStatusList({ [OTHER]: power(4) }, { sentAt: minutesLater(1) }),
    }),
  );
  await simulateReports(page, (route, { zoneId }) =>
    acceptReport(route, { id: zoneId, ...outage(1) }, minutesLater(0.5)),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  const panel = findPanel(page);
  const answer = panel.getByText(/^1\sréponse/);
  await panel.getByRole("button", { name: "Non, pas de courant" }).click();
  await expect(answer).toBeVisible();

  await advance(page, 61);
  await expect.poll(() => service.calls).toBe(2);
  await expect(answer).toBeVisible();

  await page.reload();
  await advance(page, 0.1);
  await expect(answer).toBeVisible();
  await expect(panel.getByText("Coupure à confirmer")).toBeVisible();

  // Un état calculé après la réponse reprend la main.
  service.answer = (route) =>
    route.fulfill({
      json: buildStatusList(
        { [HOME]: outage(4) },
        { calculatedAt: minutesLater(2) },
      ),
    });
  await advance(page, 61);
  await expectAnswers(page, 4);
});

test("la suspension des réponses est relue à chaque mise à jour", async ({
  page,
}) => {
  const answerWith =
    (areReportsSuspended: boolean): Answer =>
    (route, call) =>
      route.fulfill({
        json: buildStatusList(
          { [HOME]: outage(4) },
          { areReportsSuspended, calculatedAt: minutesLater(call) },
        ),
      });
  const service = await simulateService(page, answerWith(false));
  await simulateReports(page, (route) =>
    route.fulfill({
      status: 503,
      json: { error: { code: "reports_suspended", message: "Refus" } },
    }),
  );
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  const suspended = page.getByText("Les réponses sont suspendues");
  const no = page.getByRole("button", { name: "Non, pas de courant" });
  await expect(no).toBeVisible();

  service.answer = answerWith(true);
  await advance(page, 61);
  await expect(suspended).toBeVisible();
  await expect(no).toHaveCount(0);

  service.answer = answerWith(false);
  await advance(page, 61);
  await expect(no).toBeVisible();
  await expect(suspended).toHaveCount(0);

  // Apprise par un refus, elle est relue aussi.
  await no.click();
  await expect(suspended).toBeVisible();
  await advance(page, 61);
  await expect(suspended).toHaveCount(0);
  // La réponse refusée attend toujours, et on peut en changer.
  await page.getByRole("button", { name: "Changer de réponse" }).click();
  await expect(no).toBeVisible();
});

test("une mise à jour ne déplace pas le clavier et n'est pas annoncée", async ({
  page,
}) => {
  await simulateService(page, countCalls(HOME, outage));
  await openWithHomeZone(page, HOME);
  await advance(page, 0.1);
  await expectAnswers(page, 3);
  const yes = page.getByRole("button", { name: "Oui, j’ai du courant" });
  await yes.focus();

  await advance(page, 61);
  await expectAnswers(page, 4);
  await expect(yes).toBeFocused();
  // Rien de ce qui change n'est dans une région annoncée.
  const live = page.locator(
    "[role=status], [role=alert], [role=log], [aria-live]",
  );
  await expect(live.filter({ hasText: /Mise à jour|réponses/ })).toHaveCount(0);
  await expect(live.filter({ has: findDataAge(page) })).toHaveCount(0);
});
