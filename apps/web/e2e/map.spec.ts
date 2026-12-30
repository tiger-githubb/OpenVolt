import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "./simulated-api";

type Point = { x: number; y: number };

const findMap = (page: Page) =>
  page.getByRole("application", { name: "Carte de Lomé et de ses environs" });

async function openMap(page: Page) {
  await page.goto("/");
  await expect(findMap(page).getByText("Lomé-2")).toBeVisible();
}

/** L'endroit où un nom est écrit à l'écran. */
async function locate(name: Locator): Promise<Point> {
  const box = await name.boundingBox();
  if (!box) {
    throw new Error("Ce nom n'est pas affiché");
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Un point de la carte que rien ne recouvre, près d'un nom affiché. */
async function findFreePoint(page: Page) {
  return locate(findMap(page).getByText("Lomé-2"));
}

/** La distance entre deux noms, qui grandit avec le zoom. */
async function measureGap(page: Page) {
  const first = await locate(findMap(page).getByText("Lomé-2"));
  const second = await locate(findMap(page).getByText("Akakopé"));
  return Math.hypot(second.x - first.x, second.y - first.y);
}

/** Attend que la carte soit agrandie de ce facteur depuis l'écart mesuré. */
async function expectZoom(page: Page, gapBefore: number, factor: number) {
  await expect
    .poll(async () => (await measureGap(page)) / gapBefore)
    .toBeCloseTo(factor, 1);
}

async function countVisibleNames(page: Page) {
  return findMap(page).locator("text:visible").count();
}

async function findOverlappingNames(page: Page) {
  return findMap(page)
    .locator("text")
    .evaluateAll((names) => {
      // Trier ici et non avec `:visible` : la carte peut zoomer entre le choix
      // des noms et leur mesure.
      const boxes = names
        .filter((name) => name.checkVisibility({ visibilityProperty: true }))
        .map((name) => ({
          name: name.textContent,
          box: name.getBoundingClientRect(),
        }));
      return boxes.flatMap((first, index) =>
        boxes
          .slice(index + 1)
          .filter(
            ({ box }) =>
              box.left < first.box.right &&
              first.box.left < box.right &&
              box.top < first.box.bottom &&
              first.box.top < box.bottom,
          )
          .map((second) => `${first.name} / ${second.name}`),
      );
    });
}

test("la carte montre les zones ouvertes et les préfectures, sans service externe", async ({
  page,
  baseURL,
}) => {
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(baseURL ?? "")) {
      externalRequests.push(request.url());
    }
  });
  await openMap(page);

  await expect(page.locator('[data-zone-id^="z"]')).toHaveCount(107);
  await expect(page.locator('[data-zone-id^="p"]')).toHaveCount(37);
  expect(externalRequests).toEqual([]);
});

test("la carte affiche ses sources", async ({ page }) => {
  await openMap(page);

  await expect(
    page.getByRole("link", { name: "OpenStreetMap" }),
  ).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  await expect(page.getByRole("link", { name: "HDX" })).toHaveAttribute(
    "href",
    "https://data.humdata.org/dataset/cod-ab-tgo",
  );
});

test("la carte suit la souris", async ({ page }) => {
  await openMap(page);
  const name = findMap(page).getByText("Lomé-2");
  const start = await findFreePoint(page);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x - 60, start.y + 40, { steps: 5 });
  await page.mouse.up();

  const end = await locate(name);
  expect(end.x).toBeCloseTo(start.x - 60, 0);
  expect(end.y).toBeCloseTo(start.y + 40, 0);
});

test("la molette zoome sur l'endroit visé", async ({ page }) => {
  await openMap(page);
  const start = await findFreePoint(page);
  const namesBefore = await countVisibleNames(page);

  await page.mouse.move(start.x, start.y);
  await page.mouse.wheel(0, -500);

  await expect.poll(() => countVisibleNames(page)).not.toBe(namesBefore);
  const end = await locate(findMap(page).getByText("Lomé-2"));
  expect(Math.abs(end.x - start.x)).toBeLessThan(8);
  expect(Math.abs(end.y - start.y)).toBeLessThan(8);
});

test("la carte se déplace à un doigt et zoome à deux doigts", async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, "Demande un écran tactile");
  await openMap(page);
  const map = findMap(page);
  const start = await findFreePoint(page);
  const session = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    touchPoints: Point[],
  ) => session.send("Input.dispatchTouchEvent", { type, touchPoints });

  await touch("touchStart", [start]);
  await touch("touchMove", [{ x: start.x - 20, y: start.y + 15 }]);
  await touch("touchMove", [{ x: start.x - 40, y: start.y + 30 }]);
  await touch("touchEnd", []);
  const moved = await locate(map.getByText("Lomé-2"));
  expect(moved.x).toBeCloseTo(start.x - 40, 0);
  expect(moved.y).toBeCloseTo(start.y + 30, 0);

  const gapBefore = await measureGap(page);
  const pinch = (spread: number) => [
    { x: moved.x - spread, y: moved.y },
    { x: moved.x + spread, y: moved.y },
  ];
  await touch("touchStart", pinch(40));
  await touch("touchMove", pinch(50));
  await touch("touchMove", pinch(60));
  await touch("touchEnd", []);
  await expectZoom(page, gapBefore, 1.5);
});

test("les boutons zooment, montrent le Togo et ramènent à Lomé", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Sur téléphone, on zoome avec deux doigts");
  await openMap(page);
  const map = findMap(page);
  const gapBefore = await measureGap(page);

  await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  await expectZoom(page, gapBefore, 1.8 ** 2);
  await page.getByRole("button", { name: "Dézoomer" }).click();
  await page.getByRole("button", { name: "Dézoomer" }).click();
  await expectZoom(page, gapBefore, 1);

  await page.getByRole("button", { name: "Voir tout le Togo" }).click();
  await expect(map.getByText("Blitta")).toBeInViewport();
  await expect(map.getByText("Lomé-2")).toBeHidden();
  await page.getByRole("button", { name: "Revenir à Lomé" }).click();
  await expect(map.getByText("Lomé-2")).toBeInViewport();
});

test("la carte s'utilise au clavier", async ({ page }) => {
  await openMap(page);
  const map = findMap(page);
  const start = await findFreePoint(page);

  await map.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => (await findFreePoint(page)).x)
    .toBeCloseTo(start.x - 80, 0);
  const gapBefore = await measureGap(page);
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await expectZoom(page, gapBefore, 1.8 ** 2);
  await page.keyboard.press("-");
  await page.keyboard.press("-");
  await expectZoom(page, gapBefore, 1);
});

test("les noms ne se chevauchent à aucun niveau de zoom", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "Voir tout le Togo" }).click();
  await expect(findMap(page).getByText("Blitta")).toBeInViewport();
  const center = await locate(findMap(page));
  await page.mouse.move(center.x, center.y / 2);

  for (let step = 0; step < 25; step += 1) {
    expect(await findOverlappingNames(page)).toEqual([]);
    await page.mouse.wheel(0, -150);
    await page.waitForTimeout(30);
  }
});

test("un bouton montre tout le Togo, puis ramène à Lomé", async ({ page }) => {
  await openMap(page);
  await page.getByRole("button", { name: "Voir tout le Togo" }).click();
  await expect(findMap(page).getByText("Blitta")).toBeInViewport();
  await page.getByRole("button", { name: "Revenir à Lomé" }).click();
  await expect(findMap(page).getByText("Lomé-2")).toBeInViewport();
});

test("une carte impossible à charger peut être redemandée", async ({
  page,
}) => {
  await page.route("**/*.geojson", (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByText("La carte n’a pas pu être chargée."),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ezo" })).toBeVisible();

  await page.unroute("**/*.geojson");
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(findMap(page).getByText("Lomé-2")).toBeVisible();
});
