import { expect, type Page } from "@playwright/test";

import { openWithHomeZone, test } from "./simulated-api";

const readBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

// Le réglage du téléphone ne compte pas.
test.use({ colorScheme: "dark" });

test("Ezo s'ouvre en clair, puis garde le thème choisi", async ({ page }) => {
  await openWithHomeZone(page, "z044");
  const useDark = page.getByRole("button", { name: "Passer en sombre" });
  await expect(useDark).toBeVisible();
  const light = await readBackground(page);

  await useDark.click();
  const useLight = page.getByRole("button", { name: "Passer en clair" });
  await expect(useLight).toBeVisible();
  expect(await readBackground(page)).not.toBe(light);

  await page.reload();
  await expect(useLight).toBeVisible();
  expect(await readBackground(page)).not.toBe(light);

  await useLight.click();
  await expect(useDark).toBeVisible();
  expect(await readBackground(page)).toBe(light);
});
