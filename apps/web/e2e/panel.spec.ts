import { expect, type Page } from "@playwright/test";

import { openWithHomeZone, test } from "./simulated-api";

const BE_KPOTA = "z044";

const findHideButton = (page: Page) =>
  page.getByRole("button", { name: "Masquer le panneau" });

const findShowButton = (page: Page) =>
  page.getByRole("button", { name: /^Afficher le panneau/ });

test("on cache le panneau pour ne voir que la carte, puis on le rouvre", async ({
  page,
}) => {
  await openWithHomeZone(page, BE_KPOTA);
  const sheet = page.getByRole("article");
  await expect(sheet).toBeVisible();
  await findHideButton(page).click();

  await expect(sheet).toBeHidden();
  // Il ne reste qu'un bouton : celui qui rouvre le panneau.
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(findShowButton(page)).toBeFocused();
  await expect(findShowButton(page)).toHaveText("Bè-Kpota");
  await expect(
    page.getByRole("img", { name: "Ma zone : Bè-Kpota" }),
  ).toBeInViewport();

  await page.keyboard.press("Enter");
  await expect(sheet).toBeVisible();
  await expect(findHideButton(page)).toBeFocused();
});

test("panneau caché, toucher une zone ouvre sa fiche", async ({ page }) => {
  await openWithHomeZone(page, BE_KPOTA);
  await findHideButton(page).click();
  await expect(findShowButton(page)).toBeVisible();
  await page.locator('[data-zone-id="z043"]').click();

  await expect(
    page.getByRole("heading", { name: "Tokoin-Aéroport" }),
  ).toBeFocused();
  await expect(findShowButton(page)).toHaveCount(0);
});

test("à la première visite aussi, on peut regarder toute la carte", async ({
  page,
}) => {
  await page.goto("/");
  await findHideButton(page).click();
  await findShowButton(page).click();

  await expect(page.getByRole("searchbox")).toBeVisible();
});
