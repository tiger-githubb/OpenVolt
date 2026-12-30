import type { ReportSubmission } from "@openvolt/core/api";
import {
  type BrowserContext,
  expect,
  type Page,
  type Route,
} from "@playwright/test";

import {
  acceptReport,
  minutesAgo,
  openWithHomeZone,
  simulateReports,
  simulateStatuses,
  test,
} from "./simulated-api";
import { touchZone } from "./touch-zone";

const BE_KPOTA = "z044";
const OTHER = "z043";

const YES = "Oui, j’ai du courant";
const NO = "Non, pas de courant";
const WAITING = "Sera envoyé quand vous rouvrirez Ezo";
const CONFIRMED = "Votre réponse est prise en compte";
const CHANGE = "Changer de réponse";
const KEEP = "Garder ma réponse";
const RETRY = "Réessayer";

const HOUR_SECONDS = 3600;

const findPanel = (page: Page) => page.getByRole("article");
const findButton = (page: Page, name: string) =>
  findPanel(page).getByRole("button", { name, exact: true });
const findNotice = (page: Page, name: string) =>
  page.getByRole("group", { name, exact: true });

const describeAnswer = (answer: ReportSubmission["answer"]) => {
  const group = { count: 1, lastObservedAt: minutesAgo(0) };
  return answer === "outage"
    ? ({ state: "outage_unconfirmed", shade: 1, outage: group } as const)
    : ({ state: "power_unconfirmed", shade: 1, power: group } as const);
};

const accept = (route: Route, { zoneId, answer }: ReportSubmission) =>
  acceptReport(route, { id: zoneId, ...describeAnswer(answer) });

const refuse = (status: number, code: string) => (route: Route) =>
  route.fulfill({ status, json: { error: { code, message: "Refus" } } });

type Service = {
  received: ReportSubmission[];
  answer: (route: Route, submission: ReportSubmission) => Promise<void>;
};

const cutNetwork = (route: Route) => route.abort("internetdisconnected");

/** Un service qui répond d'abord comme si le réseau était coupé. */
async function simulateService(page: Page, known?: Service): Promise<Service> {
  const service = known ?? { received: [], answer: cutNetwork };
  await simulateReports(page, async (route, submission) => {
    service.received.push(submission);
    await service.answer(route, submission);
  });
  return service;
}

/** Le navigateur annonce le retour du réseau à la page. */
async function restoreNetwork(page: Page, service: Service) {
  service.answer = accept;
  await page.evaluate(() => dispatchEvent(new Event("online")));
}

async function setTabHidden(page: Page, isHidden: boolean) {
  await page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: hidden,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, isHidden);
}

const readPending = (page: Page) =>
  page.evaluate(() => localStorage.getItem("ezo.pending-reports"));

/** Un second onglet, ou la visite suivante. */
async function openAnotherPage(context: BrowserContext, service: Service) {
  const page = await context.newPage();
  await simulateStatuses(page, {});
  await simulateService(page, service);
  await openWithHomeZone(page, BE_KPOTA);
  return page;
}

async function answerOffline(page: Page) {
  const service = await simulateService(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await expect(findNotice(page, WAITING)).toBeFocused();
  return service;
}

test("sans réseau, la réponse attend, puis part à son retour", async ({
  page,
}) => {
  const service = await answerOffline(page);
  await expect(findNotice(page, WAITING)).toContainText("Pas de courant");
  // Elle n'est pas comptée : ni dans la fiche, ni comme prise en compte.
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  await expect(findNotice(page, CONFIRMED)).toHaveCount(0);

  await restoreNetwork(page, service);
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  await expect(findPanel(page).getByText("Coupure à confirmer")).toBeVisible();
  await expect(findNotice(page, WAITING)).toHaveCount(0);
  expect(service.received).toHaveLength(2);
  expect(service.received[1]?.submissionId).toBe(
    service.received[0]?.submissionId,
  );
  expect(await readPending(page)).toBeNull();
});

test("la réponse survit à la fermeture et part à l'ouverture suivante, une seule fois", async ({
  page,
  context,
}) => {
  const service = await answerOffline(page);
  await page.reload();
  await expect(findNotice(page, WAITING)).toBeVisible();
  await page.close();

  service.answer = accept;
  const next = await openAnotherPage(context, service);
  await expect(findNotice(next, CONFIRMED)).toBeVisible();
  const count = service.received.length;
  await next.reload();
  await expect(findNotice(next, CONFIRMED)).toBeVisible();
  expect(service.received).toHaveLength(count);
  const ids = service.received.map(({ submissionId }) => submissionId);
  expect(new Set(ids).size).toBe(1);
});

test("la réponse attend dans sa fiche quand on en ouvre une autre", async ({
  page,
  hasTouch,
}) => {
  const service = await answerOffline(page);
  await findButton(page, CHANGE).click();
  await touchZone(page, { id: OTHER, hasTouch });
  await expect(
    findPanel(page).getByText("Autre zone", { exact: true }),
  ).toBeVisible();
  await expect(findNotice(page, WAITING)).toHaveCount(0);
  await findButton(page, YES).click();
  await expect(findNotice(page, WAITING)).toContainText("Courant disponible");
  await findButton(page, "Revenir à Ma zone").click();
  await expect(findNotice(page, WAITING)).toContainText("Pas de courant");

  service.received.length = 0;
  await restoreNetwork(page, service);
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  await expect.poll(() => readPending(page)).toBeNull();
  expect(service.received.map(({ zoneId }) => zoneId).sort()).toEqual([
    OTHER,
    BE_KPOTA,
  ]);
});

test("« pas de courant » sans réseau, puis « revenu » en ligne : seule la dernière part", async ({
  page,
}) => {
  const service = await answerOffline(page);
  await findButton(page, CHANGE).click();
  service.answer = accept;
  await findButton(page, YES).click();

  await expect(findNotice(page, CONFIRMED)).toContainText("Courant disponible");
  expect(service.received.map(({ answer }) => answer)).toEqual([
    "outage",
    "power",
  ]);
  expect(await readPending(page)).toBeNull();
});

test("après l'échec d'une correction, garder sa réponse laisse la correction en attente", async ({
  page,
}) => {
  const service = await simulateService(page);
  service.answer = accept;
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await findButton(page, "Corriger ma réponse").click();
  service.answer = cutNetwork;
  await findButton(page, YES).click();
  await findButton(page, CHANGE).click();
  await findButton(page, KEEP).click();

  // La correction est peut-être arrivée : l'ancienne réponse serait fausse.
  await expect(findNotice(page, WAITING)).toBeFocused();
  await expect(findNotice(page, WAITING)).toContainText("Courant disponible");
  await expect(findNotice(page, CONFIRMED)).toHaveCount(0);

  await page.reload();
  await expect(findNotice(page, WAITING)).toBeVisible();
  await restoreNetwork(page, service);
  await expect(findNotice(page, CONFIRMED)).toContainText("Courant disponible");
  const [first, ...corrections] = service.received;
  const ids = corrections.map(({ submissionId }) => submissionId);
  expect(new Set(ids).size).toBe(1);
  for (const { replacesSubmissionId } of corrections) {
    expect(replacesSubmissionId).toBe(first?.submissionId);
  }
});

test("deux onglets partagent la réponse en attente et la dernière donnée gagne", async ({
  page,
  context,
}) => {
  const service = await answerOffline(page);
  const second = await openAnotherPage(context, service);
  await expect(findNotice(second, WAITING)).toContainText("Pas de courant");
  await findButton(second, CHANGE).click();
  await findButton(second, YES).click();
  await expect(findNotice(page, WAITING)).toContainText("Courant disponible");

  service.received.length = 0;
  await Promise.all([
    restoreNetwork(page, service),
    restoreNetwork(second, service),
  ]);
  for (const tab of [page, second]) {
    await expect(findNotice(tab, CONFIRMED)).toContainText(
      "Courant disponible",
    );
  }
  const ids = service.received.map(({ submissionId }) => submissionId);
  expect(new Set(ids).size).toBe(1);
  expect(service.received[0]?.answer).toBe("power");
});

for (const [status, code, title] of [
  [409, "zone_locked", "Cette zone n’est pas encore ouverte"],
  [429, "zone_limit_reached", "Vous avez déjà répondu pour 3 zones"],
  [409, "invalid_replacement", "Cette réponse ne peut plus être corrigée"],
] as const) {
  test(`à l'envoi différé, le refus « ${code} » est expliqué et la réponse retirée`, async ({
    page,
  }) => {
    const service = await answerOffline(page);
    service.answer = refuse(status, code);
    await page.reload();

    await expect(findNotice(page, title)).toContainText(
      "Votre réponse pour Bè-Kpota : pas de courant",
    );
    await expect(findNotice(page, WAITING)).toHaveCount(0);
    expect(await readPending(page)).toBeNull();
    await page.getByRole("button", { name: "J’ai compris" }).click();
    await expect(findNotice(page, title)).toHaveCount(0);
    await expect(
      findPanel(page).getByRole("heading", { name: /^Avez-vous/ }),
    ).toBeFocused();
  });
}

test("le sort d'une réponse se lit aussi hors de la fiche de sa zone", async ({
  page,
}) => {
  const service = await answerOffline(page);
  await page.getByRole("tab", { name: "En ce moment" }).click();
  service.answer = refuse(409, "zone_locked");
  await page.evaluate(() => dispatchEvent(new Event("online")));

  const notice = findNotice(page, "Cette zone n’est pas encore ouverte");
  await expect(notice).toContainText("Bè-Kpota");
  await page.getByRole("button", { name: "J’ai compris" }).click();
  await expect(notice).toHaveCount(0);
});

for (const [name, fail] of [
  ["une suspension", refuse(503, "reports_suspended")],
  ["trop de demandes", refuse(429, "too_many_requests")],
  [
    "une panne",
    (route: Route) => route.fulfill({ status: 500, body: "Erreur" }),
  ],
] as const) {
  test(`${name} garde la réponse en attente`, async ({ page }) => {
    const service = await answerOffline(page);
    service.answer = fail;
    await page.reload();
    await expect(findNotice(page, WAITING)).toBeVisible();
    await expect.poll(() => service.received.length).toBe(2);
    expect(await readPending(page)).not.toBeNull();

    service.answer = accept;
    await page.reload();
    await expect(findNotice(page, CONFIRMED)).toBeVisible();
  });
}

test("pendant une suspension, la réponse en attente reste visible", async ({
  page,
}) => {
  const service = await answerOffline(page);
  service.answer = refuse(503, "reports_suspended");
  await simulateStatuses(page, {}, { areReportsSuspended: true });
  await page.reload();

  await expect(findNotice(page, "Les réponses sont suspendues")).toBeVisible();
  await expect(findNotice(page, WAITING)).toContainText("Pas de courant");
  await expect(findButton(page, RETRY)).toHaveCount(0);
});

test("la réponse en attente se voit même sans l'état des zones", async ({
  page,
}) => {
  await answerOffline(page);
  await page.route("**/v1/zones/status", cutNetwork);
  await page.reload();
  await expect(findNotice(page, WAITING)).toBeVisible();
});

test.describe("avec le temps qui passe", () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date("2026-06-01T12:00:00Z") });
    await page.addInitScript(() => {
      AbortSignal.timeout = () => new AbortController().signal;
      Math.random = () => 0.5;
    });
  });

  test("l'ancienneté est celle du moment de l'envoi, même après une réouverture", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    service.answer = accept;
    await page.clock.setSystemTime(new Date("2026-06-01T12:40:30Z"));
    await page.reload();

    await expect(findNotice(page, CONFIRMED)).toContainText(/il y a 40\smin/);
    const age = service.received.at(-1)?.ageSeconds;
    expect(age).toBeGreaterThanOrEqual(40 * 60);
    expect(age).toBeLessThan(41 * 60);
  });

  test("entre 2 et 24 heures, la réponse est enregistrée sans changer la carte", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    service.answer = (route, { zoneId }) => acceptReport(route, { id: zoneId });
    await page.clock.setSystemTime(new Date("2026-06-01T15:01:00Z"));
    await page.reload();

    const notice = findNotice(page, "Votre réponse est enregistrée");
    await expect(notice).toContainText(/pas de courant, il y a 3\sh/);
    await expect(notice).toContainText("sans changer la carte");
    await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
    await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
    expect(service.received.at(-1)?.ageSeconds).toBeGreaterThan(
      2 * HOUR_SECONDS,
    );
  });

  test("après 24 heures, la réponse est abandonnée et c'est dit une seule fois", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    service.answer = accept;
    await page.clock.setSystemTime(new Date("2026-06-02T12:01:00Z"));
    await page.reload();

    const notice = findNotice(page, "Votre réponse ne sera plus envoyée");
    await expect(notice).toContainText(/plus de 24\sh/);
    await expect(findNotice(page, WAITING)).toHaveCount(0);
    await expect(findButton(page, NO)).toBeVisible();
    await page.reload();
    await expect(findButton(page, NO)).toBeVisible();
    await expect(notice).toHaveCount(0);
    expect(service.received).toHaveLength(1);
  });

  test("si l'heure recule dans la page, l'ancienneté ne diminue pas", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    await page.clock.runFor("10:00");
    await page.clock.setSystemTime(new Date("2026-06-01T09:00:00Z"));
    service.answer = accept;
    await findButton(page, RETRY).click();

    await expect(findNotice(page, CONFIRMED)).toBeVisible();
    const age = service.received.at(-1)?.ageSeconds;
    expect(age).toBeGreaterThanOrEqual(600);
    expect(age).toBeLessThan(660);
  });

  test("si l'heure recule entre deux visites, la réponse est abandonnée", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    service.answer = accept;
    await page.clock.setSystemTime(new Date("2026-06-01T09:00:00Z"));
    await page.reload();

    await expect(
      findNotice(page, "Votre réponse ne sera plus envoyée"),
    ).toContainText("L’heure de ce téléphone a changé");
    expect(service.received).toHaveLength(1);
  });

  test("les nouveaux essais s'espacent, sauf quand on revient sur la page", async ({
    page,
  }) => {
    const service = await answerOffline(page);
    await page.clock.runFor("02:00");
    expect(service.received).toHaveLength(1);
    await page.clock.runFor("00:20");
    await expect.poll(() => service.received.length).toBe(2);

    await expect(findButton(page, RETRY)).toBeEnabled();
    await setTabHidden(page, true);
    service.answer = accept;
    await page.clock.runFor("30:00");
    expect(service.received).toHaveLength(2);
    await setTabHidden(page, false);
    await page.clock.runFor("00:01");
    await expect(findNotice(page, CONFIRMED)).toBeVisible();
  });
});

test("un stockage plein n'empêche ni d'envoyer, ni de réessayer pendant la visite", async ({
  page,
}) => {
  const service = await simulateService(page);
  await openWithHomeZone(page, BE_KPOTA);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Plein", "QuotaExceededError");
    };
  });
  await findButton(page, NO).click();
  // Fermer la page perdrait la réponse : ne pas promettre l'inverse.
  await expect(
    findNotice(page, "Votre réponse n’a pas pu être envoyée"),
  ).toContainText("Laissez cette page ouverte");

  await restoreNetwork(page, service);
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
});

test("une attente abîmée est ignorée, et rien d'inutile n'est gardé", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("ezo.pending-reports", '[{"zoneId":"z044"}]');
  });
  const service = await simulateService(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await expect(findNotice(page, WAITING)).toBeVisible();

  const [pending] = JSON.parse((await readPending(page)) ?? "[]") as unknown[];
  expect(pending).toEqual({
    submissionId: service.received[0]?.submissionId,
    zoneId: BE_KPOTA,
    answer: "outage",
    observedAt: expect.any(Number),
  });
});
