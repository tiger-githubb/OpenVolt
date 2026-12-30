import { type OpeningRequest, openingRequestSchema } from "@openvolt/core/api";
import { expect, type Page, type Route } from "@playwright/test";

import { openWithHomeZone, simulateStatuses, test } from "./simulated-api";

const BE_KPOTA = "z044";
const BLITTA = "p01";
const KOZAH = "p12";

const REQUEST = "Demander l’ouverture";
const CONFIRMED = "Votre demande est enregistrée";
const FAILED = "Votre demande n’a pas pu être envoyée";
const NAVIGATION = ["Voir une autre zone", "Changer de zone"];

const findPanel = (page: Page) => page.getByRole("article");

const findButton = (page: Page, name: string) =>
  findPanel(page).getByRole("button", { name, exact: true });

const findNotice = (page: Page, name: string) =>
  findPanel(page).getByRole("group", { name, exact: true });

const accept = (route: Route, { prefectureId }: OpeningRequest) =>
  route.fulfill({ status: 201, json: { prefectureId } });

/** Répond aux demandes et garde ce que le téléphone a envoyé. */
async function simulateRequests(page: Page, answer = accept) {
  const received: OpeningRequest[] = [];
  await page.route("**/v1/opening-requests", async (route) => {
    const request = openingRequestSchema.parse(route.request().postDataJSON());
    received.push(request);
    await answer(route, request);
  });
  return received;
}

/** Ouvre la fiche d'une autre zone que la sienne, par la recherche. */
async function visit(page: Page, name: string) {
  await findButton(page, "Voir une autre zone").click();
  await page.getByRole("searchbox").fill(name);
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await expect(findPanel(page).getByRole("heading", { name })).toBeVisible();
}

test("une préfecture verrouillée propose seulement de demander son ouverture", async ({
  page,
}) => {
  await openWithHomeZone(page, BLITTA);

  await expect(findPanel(page).getByText("Pas encore ouvert")).toBeVisible();
  await expect(findPanel(page).getByRole("button")).toHaveText([
    REQUEST,
    ...NAVIGATION,
  ]);
  await expect(findPanel(page).getByText(/Avez-vous du courant/)).toHaveCount(
    0,
  );
});

test("on demande l'ouverture de sa préfecture, et la confirmation reste", async ({
  page,
}) => {
  const received = await simulateRequests(page);
  await openWithHomeZone(page, BLITTA);
  await findButton(page, REQUEST).click();

  const confirmation = findNotice(page, CONFIRMED);
  await expect(confirmation).toBeFocused();
  await expect(confirmation).toContainText("Aucune date n’est prévue");
  await expect(findButton(page, REQUEST)).toHaveCount(0);

  await page.reload();
  await expect(confirmation).toBeVisible();
  // À l'arrivée, la confirmation ne prend pas le focus : rien ne vient de se passer.
  await expect(confirmation).not.toBeFocused();
  await expect(findPanel(page).getByRole("button")).toHaveText(NAVIGATION);

  expect(received).toEqual([
    { prefectureId: BLITTA, phoneCode: expect.any(String) },
  ]);
});

test("on demande aussi l'ouverture d'une autre préfecture que la sienne", async ({
  page,
}) => {
  const received = await simulateRequests(page);
  await openWithHomeZone(page, BE_KPOTA);
  await visit(page, "Kozah");
  await expect(findPanel(page).getByRole("button")).toHaveText([
    REQUEST,
    "Voir une autre zone",
    "Revenir à Ma zone",
  ]);
  await findButton(page, REQUEST).click();
  await expect(findNotice(page, CONFIRMED)).toBeFocused();

  // Chaque préfecture a sa demande, avec le même code de téléphone.
  await visit(page, "Blitta");
  await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
  await findButton(page, REQUEST).click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  await visit(page, "Kozah");
  await expect(findNotice(page, CONFIRMED)).toBeVisible();

  expect(received.map(({ prefectureId }) => prefectureId)).toEqual([
    KOZAH,
    BLITTA,
  ]);
  expect(new Set(received.map(({ phoneCode }) => phoneCode)).size).toBe(1);
});

test("au clavier, l'échec du réseau est expliqué puis on réessaie", async ({
  page,
}) => {
  let isFailing = true;
  const received = await simulateRequests(page, (route, request) =>
    isFailing ? route.abort() : accept(route, request),
  );
  await openWithHomeZone(page, BLITTA);
  await findButton(page, REQUEST).focus();
  await page.keyboard.press("Enter");

  await expect(findNotice(page, FAILED)).toBeFocused();
  await expect(findNotice(page, FAILED)).toContainText(
    "Votre demande ne comptera qu’une fois.",
  );

  isFailing = false;
  await page.keyboard.press("Tab");
  await expect(findButton(page, "Réessayer")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(findNotice(page, CONFIRMED)).toBeFocused();
  // La même demande : la base la reconnaît si la première était arrivée.
  expect(received).toHaveLength(2);
  expect(received[1]).toEqual(received[0]);
});

test("pendant l'envoi, un second appui n'envoie rien", async ({ page }) => {
  const { promise: answered, resolve: answer } =
    Promise.withResolvers<undefined>();
  const received = await simulateRequests(page, async (route, request) => {
    await answered;
    await accept(route, request);
  });
  await openWithHomeZone(page, BLITTA);
  await findButton(page, REQUEST).click();

  await expect(findPanel(page).getByRole("status")).toHaveText(
    "Envoi de votre demande…",
  );
  await expect(findButton(page, REQUEST)).toBeDisabled();
  await expect(findButton(page, REQUEST)).toBeFocused();
  await findButton(page, REQUEST).click({ force: true });
  answer(undefined);
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
  expect(received).toHaveLength(1);
});

for (const [status, code, title] of [
  [400, "invalid_request", "Votre demande n’a pas été comprise"],
  [404, "unknown_prefecture", "Cette préfecture n’existe plus"],
  [409, "prefecture_open", "Cette préfecture est déjà ouverte"],
] as const) {
  test(`le refus « ${code} » est expliqué simplement`, async ({ page }) => {
    await simulateRequests(page, (route) =>
      route.fulfill({ status, json: { error: { code, message: "Refus" } } }),
    );
    await openWithHomeZone(page, BLITTA);
    await findButton(page, REQUEST).click();

    await expect(findNotice(page, title)).toBeFocused();
    await page.reload();
    await expect(findNotice(page, CONFIRMED)).toHaveCount(0);
  });
}

test("on peut demander l'ouverture même si l'état des zones ne charge pas", async ({
  page,
}) => {
  await simulateRequests(page);
  await page.route("**/v1/zones/status", (route) => route.abort());
  await openWithHomeZone(page, BLITTA);
  await findButton(page, REQUEST).click();

  await expect(findNotice(page, CONFIRMED)).toBeFocused();
});

test("la demande reste confirmée pendant la visite si le stockage est bloqué", async ({
  page,
}) => {
  await simulateRequests(page);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Stockage bloqué");
    };
  });
  await page.addInitScript(() => {
    Storage.prototype.getItem = (key) =>
      key === "ezo.home-zone" ? "p01" : null;
  });
  await page.goto("/");
  await findButton(page, REQUEST).click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();

  await visit(page, "Kozah");
  await findButton(page, "Revenir à Ma zone").click();
  await expect(findNotice(page, CONFIRMED)).toBeVisible();
});

test("une zone locale verrouillée ne propose pas de demande : elle se fait par préfecture", async ({
  page,
}) => {
  await simulateStatuses(page, {}, { lockedIds: [BE_KPOTA] });
  await openWithHomeZone(page, BE_KPOTA);

  await expect(findPanel(page).getByText("Pas encore ouvert")).toBeVisible();
  await expect(findPanel(page).getByRole("button")).toHaveText(NAVIGATION);
});
