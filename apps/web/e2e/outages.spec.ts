import { expect, type Page } from "@playwright/test";

import {
  minutesAgo,
  openWithHomeZone,
  type SimulatedStatuses,
  simulateStatuses,
  test,
} from "./simulated-api";
import { touchZone } from "./touch-zone";

const HEDZRANAWOE = "z063";

function describeOutage(
  state: "outage_likely" | "outage_unconfirmed",
  { count, minutes }: { count: number; minutes: number },
) {
  return {
    state,
    shade: 1,
    outage: { count, lastObservedAt: minutesAgo(minutes) },
  };
}

const OUTAGES: SimulatedStatuses = {
  // Tokoin-Aéroport, Bè-Kpota, Adétikopé puis Lomé-2.
  z043: describeOutage("outage_unconfirmed", { count: 1, minutes: 2 }),
  z044: describeOutage("outage_likely", { count: 4, minutes: 25 }),
  z072: {
    ...describeOutage("outage_likely", { count: 6, minutes: 6 }),
    isPartial: true,
    power: { count: 3, lastObservedAt: minutesAgo(5) },
  },
  z035: {
    state: "power_available",
    shade: 1,
    power: { count: 3, lastObservedAt: minutesAgo(1) },
  },
};

const findTab = (page: Page, name: "Ma zone" | "En ce moment") =>
  page.getByRole("tab", { name, exact: true });

const findOutages = (page: Page) =>
  page.getByRole("list", { name: "Zones coupées" }).getByRole("button");

const findTitle = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

async function openOutages(page: Page) {
  await openWithHomeZone(page, HEDZRANAWOE);
  await findTab(page, "En ce moment").click();
}

test("les onglets apparaissent seulement après le choix de sa zone", async ({
  page,
}) => {
  await page.goto("/");
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveCount(0);

  await page.getByRole("searchbox").fill("hedzranawoe");
  await page.getByRole("button", { name: "Hédzranawoé" }).click();
  await expect(page.getByRole("tab")).toHaveCount(0);
  await page.getByRole("button", { name: "C’est ma zone" }).click();

  await expect(page.getByRole("tab")).toHaveText(["Ma zone", "En ce moment"]);
  await expect(findTab(page, "Ma zone")).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByRole("tabpanel", { name: "Ma zone" }).getByRole("article"),
  ).toBeVisible();
});

test("la liste donne les coupures probables, puis à confirmer, de la plus récente à la plus ancienne", async ({
  page,
}) => {
  await simulateStatuses(page, OUTAGES);
  await openOutages(page);

  await expect(
    page.getByRole("tabpanel", { name: "En ce moment" }),
  ).toBeVisible();
  await expect(findOutages(page)).toHaveText([
    /^Adétikopé.*Coupure probable, partielle.*il y a 6\smin$/,
    /^Bè-Kpota.*Coupure probable.*il y a 25\smin$/,
    /^Tokoin-Aéroport.*Coupure à confirmer.*il y a 2\smin$/,
  ]);
});

test("un retour à confirmer est indiqué dans la liste", async ({ page }) => {
  await simulateStatuses(page, {
    z044: {
      ...describeOutage("outage_likely", { count: 4, minutes: 25 }),
      isReturnToConfirm: true,
      power: { count: 1, lastObservedAt: minutesAgo(3) },
    },
  });
  await openOutages(page);

  await expect(findOutages(page)).toContainText(
    "Retour de l’électricité à confirmer",
  );
});

test("toucher une zone de la liste ouvre sa fiche et la montre sur la carte", async ({
  page,
  isMobile,
}) => {
  await simulateStatuses(page, OUTAGES);
  await openOutages(page);
  await findOutages(page).filter({ hasText: "Adétikopé" }).click();

  await expect(findTitle(page, "Adétikopé")).toBeFocused();
  await expect(
    page.getByRole("article").getByText("Coupure probable, partielle"),
  ).toBeVisible();
  // Le centre de la zone est dans la partie de la carte que le panneau laisse libre.
  await expect(async () => {
    const zone = await page.locator('[data-zone-id="z072"]').boundingBox();
    const panel = await page.getByRole("tabpanel").boundingBox();
    if (!zone || !panel) {
      throw new Error("La zone ou le panneau n'est pas affiché");
    }
    if (isMobile) {
      expect(zone.y + zone.height / 2).toBeGreaterThan(0);
      expect(zone.y + zone.height / 2).toBeLessThan(panel.y);
    } else {
      expect(zone.x + zone.width / 2).toBeGreaterThan(panel.x + panel.width);
    }
  }).toPass({ timeout: 5000 });

  await page.getByRole("button", { name: "Retour" }).click();
  await expect(findTitle(page, "Coupures en ce moment")).toBeFocused();
  await expect(findOutages(page)).toHaveCount(3);
});

test("chaque onglet ramène à son contenu, même depuis la fiche d'une autre zone", async ({
  page,
}) => {
  await simulateStatuses(page, OUTAGES);
  await openOutages(page);
  await findOutages(page).first().click();
  await expect(findTitle(page, "Adétikopé")).toBeVisible();

  await findTab(page, "En ce moment").click();
  await expect(findOutages(page)).toHaveCount(3);

  await findOutages(page).first().click();
  await findTab(page, "Ma zone").click();
  await expect(findTitle(page, "Hédzranawoé")).toBeVisible();
});

test("une zone touchée sur la carte n'est pas présentée comme Ma zone", async ({
  page,
  hasTouch,
}) => {
  await openWithHomeZone(page, HEDZRANAWOE);
  await touchZone(page, { id: "z043", hasTouch });

  await expect(findTitle(page, "Tokoin-Aéroport")).toBeVisible();
  await expect(findTab(page, "Ma zone")).toHaveAttribute(
    "aria-selected",
    "false",
  );
});

test("sans coupure, la liste ne dit pas qu'il y a du courant", async ({
  page,
}) => {
  await openOutages(page);

  const panel = page.getByRole("tabpanel");
  await expect(panel.getByText("Aucune coupure signalée")).toBeVisible();
  await expect(
    panel.getByText("Selon les réponses des habitants."),
  ).toBeVisible();
  await expect(panel.getByText(/disponible/)).toHaveCount(0);
});

test("pendant le chargement, puis en cas d'échec, la liste ne dit pas qu'elle est vide", async ({
  page,
}) => {
  const { promise: failure, resolve: fail } =
    Promise.withResolvers<undefined>();
  let isFailing = true;
  await simulateStatuses(page, OUTAGES);
  await page.route("**/v1/zones/status", async (route) => {
    if (!isFailing) {
      await route.fallback();
      return;
    }
    await failure;
    await route.abort();
  });
  await openOutages(page);
  const panel = page.getByRole("tabpanel");
  const empty = panel.getByText("Aucune coupure signalée");
  await expect(panel.getByText("Chargement…")).toBeVisible();
  await expect(empty).toHaveCount(0);

  fail(undefined);
  await expect(panel.getByRole("alert")).toContainText(
    "État des zones indisponible",
  );
  await expect(empty).toHaveCount(0);

  isFailing = false;
  await panel.getByRole("button", { name: "Réessayer" }).click();
  await expect(findOutages(page)).toHaveCount(3);
});

test("la suspension des réponses est annoncée avec la liste", async ({
  page,
}) => {
  await simulateStatuses(page, OUTAGES, { areReportsSuspended: true });
  await openOutages(page);

  await expect(
    page.getByRole("group", { name: "Les réponses sont suspendues" }),
  ).toBeVisible();
  await expect(findOutages(page)).toHaveCount(3);
});

test("les onglets et la liste s'utilisent au clavier", async ({ page }) => {
  await simulateStatuses(page, OUTAGES);
  await openWithHomeZone(page, HEDZRANAWOE);
  await expect(findTitle(page, "Hédzranawoé")).toBeVisible();

  await page.keyboard.press("Tab");
  await expect(findTab(page, "Ma zone")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(findTab(page, "En ce moment")).toBeFocused();
  await expect(findOutages(page)).toHaveCount(3);
  // Le clavier reste sur les onglets : on peut continuer avec les flèches.
  await page.keyboard.press("ArrowRight");
  await expect(findTab(page, "Ma zone")).toBeFocused();
  await expect(findTitle(page, "Hédzranawoé")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(findTab(page, "En ce moment")).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Masquer le panneau" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Rechercher une zone" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(findOutages(page).first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(findTitle(page, "Adétikopé")).toBeFocused();
});

test("la carte reste visible, même avec une très longue liste", async ({
  page,
  isMobile,
}) => {
  const everywhere: SimulatedStatuses = {};
  for (let number = 1; number <= 107; number++) {
    everywhere[`z${String(number).padStart(3, "0")}`] = describeOutage(
      "outage_likely",
      { count: 3, minutes: number },
    );
  }
  await simulateStatuses(page, everywhere);
  await openOutages(page);
  await expect(findOutages(page)).toHaveCount(107);

  const overview = page.getByRole("button", {
    name: "Voir tout le Togo",
    exact: true,
  });
  await expect(overview).toBeInViewport({ ratio: 1 });
  const list = await page.getByRole("tabpanel").boundingBox();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  if (isMobile) {
    expect(list?.y).toBeGreaterThan(height * 0.3);
  } else {
    expect((list?.x ?? width) + (list?.width ?? 0)).toBeLessThan(width / 2);
  }
});
