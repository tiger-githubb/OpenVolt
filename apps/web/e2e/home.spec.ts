import { expect, test } from "@playwright/test";

test("la première page présente Ezo et son indépendance", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Ezo/);
  await expect(page.getByRole("heading", { name: "Ezo" })).toBeVisible();
  await page.getByText("Légende et infos").click();
  await expect(page.getByText(/pas un service officiel/)).toBeVisible();
});

test("la première page se lit avant le JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Ezo" })).toBeVisible();
  await context.close();
});

test("l'API répond à la même adresse que le site", async ({ request }) => {
  const response = await request.get("/health");

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({ status: "ok" });
});

test("une adresse inconnue ramène à l'accueil", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("/adresse-inconnue");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Page introuvable" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Revenir à l’accueil" }).click();
  await expect(page.getByRole("heading", { name: "Ezo" })).toBeVisible();
  expect(errors).toEqual([]);
});
