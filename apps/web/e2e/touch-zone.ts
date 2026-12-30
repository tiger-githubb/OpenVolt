import { expect, type Page } from "@playwright/test";

type TouchedZone = { id: string; hasTouch: boolean };

/** Touche une zone sur la carte, même si son nom n'a pas la place d'y être. */
export async function touchZone(page: Page, { id, hasTouch }: TouchedZone) {
  // La fiche complète réduit la carte, qui se recentre alors.
  await expect(page.getByRole("group", { name: /^Avez-vous/ })).toBeVisible();
  const zone = page.locator(`[data-zone-id="${id}"]`);
  let box = await zone.boundingBox();
  await expect(async () => {
    const previous = box;
    box = await zone.boundingBox();
    expect(box).toEqual(previous);
  }).toPass({ intervals: [100] });
  if (!box) {
    throw new Error("Cette zone n'est pas affichée");
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}
