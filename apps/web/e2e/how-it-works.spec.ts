import { expect } from "@playwright/test";

import { openWithHomeZone, test } from "./simulated-api";

const PAGE_PATH = "/comment-ca-marche";

test("la page s'ouvre depuis la carte et y ramène", async ({ page }) => {
  await openWithHomeZone(page, "z044");
  await page.getByRole("link", { name: "Comment ça marche" }).click();

  await expect(page).toHaveTitle("Comment ça marche - Ezo");
  await expect(
    page.getByRole("heading", { level: 1, name: "Comment ça marche" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Revenir à la carte" }).first().click();
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
});

test("la page se parcourt au clavier", async ({ page }) => {
  await page.goto(PAGE_PATH);
  await page.keyboard.press("Tab");

  await expect(
    page.getByRole("link", { name: "Revenir à la carte" }).first(),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Ezo" })).toBeVisible();
});

test("la page se lit sans JavaScript et tient dans 360 px", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 360, height: 740 },
  });
  const page = await context.newPage();
  await page.goto(PAGE_PATH);

  await expect(
    page.getByRole("heading", { name: "Comment un état est décidé" }),
  ).toBeVisible();
  const { width } = (await page.locator("main").boundingBox()) ?? {};
  expect(width).toBe(360);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await context.close();
});

test("l'exemple passe de « à confirmer » à « probable »", async ({ page }) => {
  await page.goto(PAGE_PATH);

  // Les états viennent des vraies règles : si elles changent, le récit aussi.
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: /19\sh/ })
      .getByText(/^Coupure/),
  ).toHaveText([
    "Coupure à confirmer",
    "Coupure à confirmer",
    "Coupure probable",
  ]);
  await expect(page.getByText(/^À partir de 3\sréponses/)).toBeVisible();
  await expect(
    page.getByText(/Une réponse compte pendant 2\sheures/),
  ).toBeVisible();
});

test("la page dit ce qui est gardé et ce qui ne l'est jamais", async ({
  page,
}) => {
  await page.goto(PAGE_PATH);

  await expect(
    page.getByText(/sont effacés après 21\sjours.*Au-delà de 30\sjours/),
  ).toBeVisible();
  await expect(page.getByText("Elle n’est jamais envoyée")).toBeVisible();
  await expect(
    page.getByText(/Votre adresse IP.*Cloudflare la traite/),
  ).toBeVisible();
  await expect(
    page.getByText("Ce n’est pas un service officiel"),
  ).toBeVisible();
});

test("les sources des cartes et le dépôt ont leurs liens", async ({ page }) => {
  await page.goto(PAGE_PATH);

  const links = {
    "Voir le projet sur GitHub": "https://github.com/tiger-githubb/OpenVolt",
    "© les contributeurs d’OpenStreetMap":
      "https://www.openstreetmap.org/copyright",
    "ODbL 1.0": "https://opendatacommons.org/licenses/odbl/1-0/",
    "OCHA, d’après GAUL, sur HDX":
      "https://data.humdata.org/dataset/cod-ab-tgo",
    "CC BY-IGO 3.0": "https://creativecommons.org/licenses/by/3.0/igo/",
  };
  for (const [name, url] of Object.entries(links)) {
    await expect(page.getByRole("link", { name })).toHaveAttribute("href", url);
  }
});
