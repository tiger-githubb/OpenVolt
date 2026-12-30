import { expect, type Page } from "@playwright/test";

import {
  acceptReport,
  minutesAgo,
  openWithHomeZone,
  simulateReports,
  test,
} from "./simulated-api";

const BE_KPOTA = "z044";
const ADAWLATO = "z001";
const BLITTA = "p01";

const findTitle = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

const findButton = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

const findHomeTab = (page: Page) =>
  page.getByRole("tab", { name: "Ma zone", selected: true });

const findLinkProblem = (page: Page) =>
  page.getByRole("group", { name: "Ce lien ne mène à aucune zone" });

test("à la première visite, la zone du lien est proposée puis confirmée", async ({
  page,
}) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    sent.push(`${request.url()} ${request.postData() ?? ""}`);
  });
  await page.goto(`/#${BE_KPOTA}`);
  await expect(page.getByText("Est-ce votre zone ?")).toBeVisible();
  await expect(findTitle(page, "Bè-Kpota")).toBeFocused();
  // Rien n'est décidé : recharger propose encore la zone.
  await page.reload();
  await findButton(page, "C’est ma zone").click();

  await expect(findHomeTab(page)).toBeVisible();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(findHomeTab(page)).toBeVisible();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  // La zone reste sur le téléphone.
  expect(sent.length).toBeGreaterThan(0);
  expect(sent.filter((request) => request.includes(BE_KPOTA))).toEqual([]);
});

test("à la première visite, on peut choisir une autre zone que celle du lien", async ({
  page,
}) => {
  await page.goto(`/#${BE_KPOTA}`);
  await findButton(page, "Choisir une autre zone").click();
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();

  // Le lien est traité : il ne revient pas.
  await page.reload();
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();
});

test("une personne qui a sa zone voit celle du lien sans perdre la sienne", async ({
  page,
}) => {
  await openWithHomeZone(page, ADAWLATO, `/#${BE_KPOTA}`);
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  await expect(page.getByText("Autre zone", { exact: true })).toBeVisible();

  await findButton(page, "Revenir à Ma zone").click();
  await expect(findTitle(page, "Adawlato")).toBeVisible();
  await expect(findHomeTab(page)).toBeVisible();

  await page.reload();
  await expect(findTitle(page, "Adawlato")).toBeVisible();
});

test("un lien vers sa propre zone ouvre Ma zone", async ({ page }) => {
  await openWithHomeZone(page, BE_KPOTA, `/#${BE_KPOTA}`);

  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  await expect(findHomeTab(page)).toBeVisible();
});

test("un lien vers une préfecture verrouillée fonctionne aussi", async ({
  page,
}) => {
  await page.goto(`/#${BLITTA}`);
  await expect(findTitle(page, "Blitta")).toBeVisible();
  await expect(page.getByText("Pas encore ouvert").first()).toBeVisible();

  await findButton(page, "C’est ma zone").click();
  await expect(findHomeTab(page)).toBeVisible();
  await expect(findTitle(page, "Blitta")).toBeVisible();
});

for (const [problem, hash] of [
  ["d'une zone disparue", "z999"],
  ["abîmé", "z04"],
  ["mal encodé", "%E0%A4%A"],
  ["piégé", "<img src=x onerror=alert(1)>"],
] as const) {
  test(`un lien ${problem} est expliqué sans bloquer`, async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.goto(`/#${hash}`);
    await expect(findLinkProblem(page)).toBeFocused();
    await expect(findTitle(page, "Définissez votre zone")).toBeVisible();

    await page.getByRole("searchbox").fill("adawlato");
    await findButton(
      page,
      "Adawlato Ville de Lomé, préfecture : Golfe",
    ).click();
    await findButton(page, "C’est ma zone").click();
    await expect(findHomeTab(page)).toBeVisible();
    await expect(findLinkProblem(page)).toHaveCount(0);
    await page.reload();
    await expect(findTitle(page, "Adawlato")).toBeVisible();
    await expect(findLinkProblem(page)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test("un lien inconnu laisse Ma zone à l'écran", async ({ page }) => {
  await openWithHomeZone(page, ADAWLATO, "/#z999");

  await expect(findLinkProblem(page)).toBeVisible();
  await expect(findTitle(page, "Adawlato")).toBeVisible();
});

test("un lien ouvert pendant la visite s'affiche, et le bouton Retour l'annule", async ({
  page,
}) => {
  await openWithHomeZone(page, ADAWLATO);
  await findButton(page, "Voir une autre zone").click();
  await expect(findTitle(page, "Voir une autre zone")).toBeVisible();

  const openLink = () =>
    page.evaluate((id) => {
      location.hash = id;
    }, BE_KPOTA);
  await openLink();
  await expect(findTitle(page, "Bè-Kpota")).toBeFocused();

  await page.goBack();
  await expect(findTitle(page, "Voir une autre zone")).toBeVisible();

  // Le même lien, déjà traité, peut être ouvert à nouveau.
  await openLink();
  await findButton(page, "Revenir à Ma zone").click();
  await expect(findTitle(page, "Adawlato")).toBeVisible();
  await openLink();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
});

const COPIED = /^Message copié/;
const NOT_COPIED = /^Le message n’a pas pu être copié/;

type SharingSettings = {
  /** Ce que fait le menu du téléphone. Sans lui, le message est copié. */
  menu?: "accepts" | "cancelled" | "broken";
  isClipboardBlocked?: boolean;
};

/** Le menu de partage et le presse-papiers simulés, avec ce qu'ils reçoivent. */
async function simulateSharing(page: Page, settings: SharingSettings) {
  const received = { menu: [] as unknown[], clipboard: [] as string[] };
  await page.exposeFunction("receiveMenu", (data: unknown) => {
    received.menu.push(data);
  });
  await page.exposeFunction("receiveClipboard", (text: string) => {
    received.clipboard.push(text);
  });
  await page.addInitScript(({ menu, isClipboardBlocked }) => {
    const { receiveMenu, receiveClipboard } = globalThis as unknown as {
      receiveMenu: (data: unknown) => Promise<void>;
      receiveClipboard: (text: string) => Promise<void>;
    };
    const share = async (data: unknown) => {
      await receiveMenu(data);
      if (menu !== "accepts") {
        throw new DOMException(
          "Refus",
          menu === "cancelled" ? "AbortError" : "NotAllowedError",
        );
      }
    };
    Object.defineProperty(navigator, "share", {
      value: menu ? share : undefined,
    });
    const writeText = (text: string) =>
      isClipboardBlocked
        ? Promise.reject(new DOMException("Refus", "NotAllowedError"))
        : receiveClipboard(text);
    Object.defineProperty(navigator, "clipboard", { value: { writeText } });
  }, settings);
  return received;
}

test("« Partager » ouvre le menu du téléphone avec le lien de la zone", async ({
  page,
  baseURL,
}) => {
  const received = await simulateSharing(page, { menu: "accepts" });
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, "Partager").click();

  await expect.poll(() => received.menu).toHaveLength(1);
  expect(received.menu).toEqual([
    {
      text: expect.stringContaining("Bè-Kpota"),
      url: `${baseURL}/#${BE_KPOTA}`,
    },
  ]);
  expect(received.clipboard).toEqual([]);
});

test("fermer le menu du téléphone n'est pas une erreur", async ({ page }) => {
  const received = await simulateSharing(page, { menu: "cancelled" });
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, "Partager").click();

  await expect.poll(() => received.menu).toHaveLength(1);
  await expect(page.getByText(COPIED)).toHaveCount(0);
  await expect(page.getByText(NOT_COPIED)).toHaveCount(0);
  expect(received.clipboard).toEqual([]);
});

for (const menu of [undefined, "broken"] as const) {
  test(`${menu ? "si le menu ne marche pas" : "sans menu de partage"}, un message prêt à coller est copié`, async ({
    page,
    baseURL,
  }) => {
    const received = await simulateSharing(page, { menu });
    await openWithHomeZone(page, BE_KPOTA);
    await findButton(page, "Partager").click();

    await expect(
      page.getByRole("status").filter({ hasText: COPIED }),
    ).toBeVisible();
    const [message] = received.clipboard;
    // Le lien finit le message : rien ne peut s'y coller.
    expect(message).toMatch(new RegExp(`\\s${baseURL}/#${BE_KPOTA}$`));
    expect(message).toContain("Bè-Kpota");
    // Lu plus tard, le message doit rester vrai.
    expect(message).not.toMatch(/coupure (probable|à confirmer)|en ce moment/i);

    // Le lien copié mène bien à la zone, chez quelqu'un d'autre.
    const neighbour = await page.context().browser()?.newPage();
    await neighbour?.goto(message?.split(/\s/).at(-1) ?? "");
    await expect(
      neighbour!.getByRole("heading", { name: "Bè-Kpota" }),
    ).toBeVisible();
    await neighbour?.close();
  });
}

test("si la copie échoue, le message reste à l'écran, déjà sélectionné", async ({
  page,
  baseURL,
}) => {
  await simulateSharing(page, { isClipboardBlocked: true });
  await openWithHomeZone(page, BE_KPOTA);
  await findButton(page, "Partager").click();

  await expect(page.getByText(NOT_COPIED)).toBeVisible();
  const message = page.getByRole("textbox", { name: "Message à partager" });
  await expect(message).toBeFocused();
  await expect(message).toHaveValue(new RegExp(`${baseURL}/#${BE_KPOTA}$`));
  expect(await page.evaluate(() => getSelection()?.toString())).toContain(
    `/#${BE_KPOTA}`,
  );
});

test("une zone verrouillée ne propose pas de la partager", async ({ page }) => {
  await openWithHomeZone(page, BLITTA);
  await expect(findTitle(page, "Blitta")).toBeVisible();
  await expect(page.getByText("Pas encore ouvert").first()).toBeVisible();

  await expect(findButton(page, "Partager")).toHaveCount(0);
});

test("le conseil sur le disjoncteur propose de demander aux voisins", async ({
  page,
  baseURL,
}) => {
  const received = await simulateSharing(page, { menu: "accepts" });
  await simulateReports(page, (route, { zoneId }) =>
    acceptReport(route, {
      id: zoneId,
      state: "outage_unconfirmed",
      shade: 1,
      outage: { count: 1, lastObservedAt: minutesAgo(0) },
      lastReport: { answer: "outage", observedAt: minutesAgo(0) },
    }),
  );
  await openWithHomeZone(page, BE_KPOTA);
  await expect(findButton(page, "Demander aux voisins")).toHaveCount(0);
  await findButton(page, "Non, pas de courant").click();

  await expect(page.getByText(/Vérifiez votre disjoncteur/)).toBeVisible();
  await findButton(page, "Demander aux voisins").click();
  await expect
    .poll(() => received.menu)
    .toEqual([expect.objectContaining({ url: `${baseURL}/#${BE_KPOTA}` })]);
});
