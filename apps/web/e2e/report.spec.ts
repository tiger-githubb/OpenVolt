import { expect, type Page, type Route } from "@playwright/test";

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
const UUID = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;

const findPanel = (page: Page) => page.getByRole("article");

const findButton = (page: Page, name: string) =>
  findPanel(page).getByRole("button", { name, exact: true });

const findNotice = (page: Page, name: string) =>
  findPanel(page).getByRole("group", { name, exact: true });

const YES = "Oui, j’ai du courant";
const NO = "Non, pas de courant";
const STILL_NO = "Toujours pas de courant";
const RETURNED = "Le courant est revenu";
const CONFIRMED = "Votre réponse est prise en compte";
const FAILED = "Sera envoyé quand vous rouvrirez Ezo";
const BREAKER = /Vérifiez votre disjoncteur/;

const outage = (count: number) =>
  ({
    state: count < 3 ? "outage_unconfirmed" : "outage_likely",
    shade: 1,
    outage: { count, lastObservedAt: minutesAgo(0) },
    lastReport: { answer: "outage", observedAt: minutesAgo(0) },
  }) as const;

const power = {
  state: "power_unconfirmed",
  shade: 1,
  power: { count: 1, lastObservedAt: minutesAgo(0) },
  lastReport: { answer: "power", observedAt: minutesAgo(0) },
} as const;

/** Une zone où ce téléphone est le seul à répondre. */
const acceptAlone = (page: Page) =>
  simulateReports(page, (route, { zoneId, answer }) =>
    acceptReport(route, {
      id: zoneId,
      ...(answer === "outage" ? outage(1) : power),
    }),
  );

const refuse = (route: Route, status: number, code: string) =>
  route.fulfill({ status, json: { error: { code, message: "Refus" } } });

test("on répond en un geste, et la fiche et la carte suivent aussitôt", async ({
  page,
}) => {
  await simulateStatuses(page, { [BE_KPOTA]: outage(2) });
  const received = await simulateReports(page, (route) =>
    acceptReport(route, { id: BE_KPOTA, ...outage(3) }),
  );
  await openWithHomeZone(page, BE_KPOTA);
  const panel = findPanel(page);
  await expect(
    panel.getByRole("heading", {
      name: "Avez-vous du courant en ce moment ?",
    }),
  ).toBeVisible();
  await expect(panel.getByText("Coupure à confirmer")).toBeVisible();
  const zone = page.locator(`[data-zone-id="${BE_KPOTA}"]`);
  const readFill = () => zone.evaluate((path) => getComputedStyle(path).fill);
  const oldFill = await readFill();

  await expect(findButton(page, YES)).toBeVisible();
  await findButton(page, NO).click();

  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  await expect(findNotice(page, CONFIRMED)).toContainText("Pas de courant");
  await expect(panel.getByText("Coupure probable")).toBeInViewport();
  await expect(panel.getByText(/^3\sréponses/)).toBeVisible();
  await expect.poll(readFill).not.toBe(oldFill);
  await expect(panel.getByText(BREAKER)).toHaveCount(0);

  expect(received).toEqual([
    {
      submissionId: expect.stringMatching(UUID),
      zoneId: BE_KPOTA,
      answer: "outage",
      ageSeconds: 0,
      phoneCode: expect.stringMatching(UUID),
    },
  ]);
});

test("après une absence de courant, on peut la prolonger puis annoncer le retour", async ({
  page,
}) => {
  const received = await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();

  await expect(findButton(page, STILL_NO)).toBeVisible();
  await expect(findButton(page, NO)).toHaveCount(0);
  // Le téléphone s'en souvient à la visite suivante.
  await page.reload();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  await findButton(page, STILL_NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  await findButton(page, RETURNED).click();

  await expect(findNotice(page, CONFIRMED)).toContainText("Courant disponible");
  await expect(findButton(page, YES)).toBeVisible();
  await expect(findButton(page, NO)).toBeVisible();

  expect(received.map(({ answer }) => answer)).toEqual([
    "outage",
    "outage",
    "power",
  ]);
  // De nouvelles réponses du même téléphone, pas des corrections.
  expect(new Set(received.map(({ phoneCode }) => phoneCode)).size).toBe(1);
  expect(new Set(received.map((report) => report.submissionId)).size).toBe(3);
  expect(received.some((report) => report.replacesSubmissionId)).toBe(false);
});

test("on corrige une réponse envoyée par erreur", async ({ page }) => {
  const received = await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();

  await findButton(page, "Corriger ma réponse").click();
  await expect(
    findPanel(page).getByRole("heading", { name: /^Avez-vous du courant/ }),
  ).toBeFocused();
  // On peut aussi changer d'avis.
  await findButton(page, "Garder ma réponse").click();
  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  await findButton(page, "Corriger ma réponse").click();
  await findButton(page, YES).click();

  await expect(findNotice(page, CONFIRMED)).toContainText("Courant disponible");
  await expect(
    findPanel(page).getByText("Électricité à confirmer"),
  ).toBeVisible();
  expect(received[1]).toMatchObject({
    answer: "power",
    phoneCode: received[0]?.phoneCode,
    replacesSubmissionId: received[0]?.submissionId,
  });
});

test("la seule absence de courant d'une zone affiche le conseil sur le disjoncteur", async ({
  page,
}) => {
  await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await expect(findPanel(page).getByText(BREAKER)).toHaveCount(0);
  await findButton(page, NO).click();
  await expect(findPanel(page).getByText(BREAKER)).toBeVisible();

  await findButton(page, RETURNED).click();
  await expect(findPanel(page).getByText(BREAKER)).toHaveCount(0);
});

test("la fiche explique quoi répondre avec un groupe, une batterie ou du solaire", async ({
  page,
}) => {
  await openWithHomeZone(page, BE_KPOTA);

  await expect(
    findPanel(page).getByText(/groupe, une batterie ou du solaire/),
  ).toContainText("« Non, pas de courant »");
  await expect(findPanel(page).getByText(/vous-même/)).toHaveCount(0);
});

test("la fiche d'une autre zone rappelle de répondre pour ce qu'on constate soi-même", async ({
  page,
  hasTouch,
}) => {
  const received = await acceptAlone(page);
  await openWithHomeZone(page, "z063");
  await expect(findButton(page, NO)).toBeVisible();
  await touchZone(page, { id: "z043", hasTouch });

  await expect(
    findPanel(page).getByText(
      "Répondez seulement si vous constatez vous-même la situation dans cette zone.",
    ),
  ).toBeVisible();
  await findButton(page, NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  expect(received[0]?.zoneId).toBe("z043");

  // Chaque zone garde sa propre dernière réponse.
  await findButton(page, "Revenir à Ma zone").click();
  await expect(findButton(page, NO)).toBeVisible();
  await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
});

for (const [name, fail] of [
  ["du réseau", (route: Route) => route.abort("internetdisconnected")],
  ["du service", (route: Route) => route.fulfill({ status: 500, body: "?" })],
  ["d'un quota", (route: Route) => route.fulfill({ status: 429, body: "?" })],
] as const) {
  test(`un échec ${name} est expliqué, et le nouvel essai garde le même envoi`, async ({
    page,
  }) => {
    let isFailing = true;
    const received = await simulateReports(page, (route) =>
      isFailing
        ? fail(route)
        : acceptReport(route, { id: BE_KPOTA, ...outage(1) }),
    );
    await openWithHomeZone(page, BE_KPOTA);
    await findButton(page, NO).click();

    await expect(findNotice(page, FAILED)).toBeFocused();
    await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
    await expect(findPanel(page).getByText("Aucune information")).toBeVisible();

    isFailing = false;
    await findButton(page, "Réessayer").click();
    await expect(findNotice(page, CONFIRMED)).toBeFocused();
    expect(received).toHaveLength(2);
    expect(received[1]?.submissionId).toBe(received[0]?.submissionId);
  });
}

test("un nouvel essai tardif envoie l'ancienneté réelle du constat", async ({
  page,
}) => {
  await page.clock.install();
  let isFailing = true;
  const received = await simulateReports(page, (route) =>
    isFailing
      ? route.abort()
      : acceptReport(route, { id: BE_KPOTA, ...outage(1) }),
  );
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await expect(findNotice(page, FAILED)).toBeVisible();

  await page.clock.runFor("10:30");
  isFailing = false;
  await findButton(page, "Réessayer").click();
  await expect(findNotice(page, CONFIRMED)).toContainText(/il y a 10\smin/);
  expect(received.at(-1)?.ageSeconds).toBeGreaterThanOrEqual(630);
  expect(received.at(-1)?.ageSeconds).toBeLessThan(650);
});

test("après un échec, on peut choisir une autre réponse", async ({ page }) => {
  await simulateReports(page, (route) => route.abort());
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await findButton(page, "Changer de réponse").click();

  await expect(findNotice(page, FAILED)).toHaveCount(0);
  await expect(findQuestion(page)).toBeFocused();
  await expect(findButton(page, YES)).toBeVisible();
});

for (const [status, code, title] of [
  [400, "invalid_request", "Votre réponse n’a pas été comprise"],
  [404, "unknown_zone", "Cette zone n’existe plus"],
  [400, "invalid_age", "Votre réponse est trop ancienne"],
  [409, "zone_locked", "Cette zone n’est pas encore ouverte"],
  [409, "invalid_replacement", "Cette réponse ne peut plus être corrigée"],
  [429, "zone_limit_reached", "Vous avez déjà répondu pour 3 zones"],
  [503, "reports_suspended", "Les réponses sont suspendues"],
] as const) {
  test(`le refus « ${code} » est expliqué simplement`, async ({ page }) => {
    await simulateReports(page, (route) => refuse(route, status, code));
    await openWithHomeZone(page, BE_KPOTA);
    await findButton(page, NO).click();

    await expect(findNotice(page, title)).toBeFocused();
    await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
    await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  });
}

const findQuestion = (page: Page) =>
  findPanel(page).getByRole("heading", { name: /^Avez-vous du courant/ });

/** Répond « Non », puis essaie de corriger en « Oui ». */
async function correctAnswer(page: Page) {
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await findButton(page, "Corriger ma réponse").click();
  await findButton(page, YES).click();
}

test("après l'échec d'une correction, changer de réponse corrige toujours", async ({
  page,
}) => {
  const received = await simulateReports(page, (route, submission) =>
    submission.answer === "power"
      ? route.abort()
      : acceptReport(route, { id: BE_KPOTA, ...outage(1) }),
  );
  await correctAnswer(page);
  await findButton(page, "Changer de réponse").click();

  await expect(findQuestion(page)).toBeFocused();
  await expect(findButton(page, STILL_NO)).toHaveCount(0);
  await expect(findButton(page, "Garder ma réponse")).toBeVisible();
  await findButton(page, NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  expect(received.map((report) => report.replacesSubmissionId)).toEqual([
    undefined,
    received[0]?.submissionId,
    received[0]?.submissionId,
  ]);
});

test("après le refus d'une correction, la réponse suivante corrige toujours", async ({
  page,
}) => {
  const received = await simulateReports(page, (route, submission) =>
    submission.answer === "power"
      ? refuse(route, 400, "invalid_age")
      : acceptReport(route, { id: BE_KPOTA, ...outage(1) }),
  );
  await correctAnswer(page);

  await expect(
    findNotice(page, "Votre réponse est trop ancienne"),
  ).toBeFocused();
  await expect(findButton(page, STILL_NO)).toHaveCount(0);
  await expect(findButton(page, "Garder ma réponse")).toBeVisible();
  await findButton(page, NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  expect(received[2]?.replacesSubmissionId).toBe(received[0]?.submissionId);
});

test("une correction refusée laisse répondre à nouveau", async ({ page }) => {
  await simulateReports(page, (route, { replacesSubmissionId }) =>
    replacesSubmissionId
      ? refuse(route, 409, "invalid_replacement")
      : acceptReport(route, { id: BE_KPOTA, ...outage(1) }),
  );
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await findButton(page, "Corriger ma réponse").click();
  await findButton(page, YES).click();

  await expect(
    findNotice(page, "Cette réponse ne peut plus être corrigée"),
  ).toBeVisible();
  await expect(findButton(page, YES)).toBeVisible();
  await expect(findButton(page, "Corriger ma réponse")).toHaveCount(0);
});

test("pendant une suspension, la fiche l'explique sans proposer de répondre", async ({
  page,
}) => {
  await simulateStatuses(
    page,
    { z061: outage(3) },
    { areReportsSuspended: true },
  );
  await openWithHomeZone(page, BE_KPOTA);

  const notice = findNotice(page, "Les réponses sont suspendues");
  await expect(notice).toBeVisible();
  await expect(findPanel(page).getByText("Aucune information")).toBeVisible();
  await expect(findButton(page, NO)).toHaveCount(0);

  // La carte et les autres zones restent consultables.
  await expect(page.locator('[data-zone-id="z061"]')).toBeVisible();
  await findButton(page, "Voir une autre zone").click();
  await page.getByRole("searchbox").fill("Zone Portuaire");
  await page.getByRole("button", { name: /^Zone Portuaire/ }).click();
  await expect(findPanel(page).getByText("Coupure probable")).toBeVisible();
  await expect(notice).toBeVisible();
  await expect(findButton(page, NO)).toHaveCount(0);
});

test("une zone verrouillée ne propose pas de répondre", async ({ page }) => {
  await openWithHomeZone(page, "p01");

  await expect(findPanel(page).getByText("Pas encore ouvert")).toBeVisible();
  await expect(findButton(page, NO)).toHaveCount(0);
});

test("pendant l'envoi, un second appui n'envoie rien", async ({ page }) => {
  const { promise: answered, resolve: answer } =
    Promise.withResolvers<undefined>();
  const received = await simulateReports(page, async (route) => {
    await answered;
    await acceptReport(route, { id: BE_KPOTA, ...outage(1) });
  });
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();

  await expect(
    findPanel(page).getByText("Envoi de votre réponse…"),
  ).toBeVisible();
  await expect(findButton(page, NO)).toBeDisabled();
  await expect(findButton(page, YES)).toBeDisabled();
  await findButton(page, NO).click({ force: true });
  answer(undefined);
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  expect(received).toHaveLength(1);
});

test("le code du téléphone n'est créé qu'à la première réponse", async ({
  page,
}) => {
  const received = await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await expect(findButton(page, NO)).toBeVisible();
  const readKeys = () => page.evaluate(() => Object.keys(localStorage));
  expect(await readKeys()).toEqual(["ezo.home-zone"]);

  await findButton(page, NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("ezo.phone-code")),
  ).toBe(received[0]?.phoneCode);
});

test("un stockage abîmé n'empêche pas de répondre", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("ezo.phone-code", "+22800000000");
    localStorage.setItem("ezo.last-answers", '{"z044":"?"}');
  });
  const received = await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();

  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  expect(received[0]?.phoneCode).toMatch(UUID);
});

test("sans stockage, la réponse et le code tiennent le temps de la visite", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Refusé", "QuotaExceededError");
    };
  });
  const received = await acceptAlone(page);
  await page.goto("/");
  await page.getByRole("searchbox").fill("Bè-Kpota");
  await page.getByRole("button", { name: "Bè-Kpota" }).click();
  await page.getByRole("button", { name: "C’est ma zone" }).click();
  await findButton(page, NO).click();
  await findButton(page, STILL_NO).click();

  await expect.poll(() => received.length).toBe(2);
  expect(received[1]?.phoneCode).toBe(received[0]?.phoneCode);
});

test("une réponse de plus de 2 heures ne se corrige plus, mais se prolonge", async ({
  page,
}) => {
  await page.clock.install();
  await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, NO).click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();

  await page.clock.runFor("02:01:00");
  await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
  await expect(findButton(page, STILL_NO)).toBeVisible();

  await page.clock.runFor("22:00:00");
  await expect(findButton(page, NO)).toBeVisible();
});

test("on répond au clavier", async ({ page }) => {
  await acceptAlone(page);
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, YES).focus();
  await page.keyboard.press("Tab");
  await expect(findButton(page, NO)).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(findButton(page, "Corriger ma réponse")).toBeFocused();
});
