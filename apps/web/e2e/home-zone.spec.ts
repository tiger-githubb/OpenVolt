import { expect, type Page } from "@playwright/test";

import { openWithHomeZone, test } from "./simulated-api";
import { touchZone } from "./touch-zone";

const findSearch = (page: Page) =>
  page.getByRole("searchbox", { name: "Quartier ou préfecture" });

const findTitle = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

async function confirmZone(page: Page) {
  await page.getByRole("button", { name: "C’est ma zone" }).click();
}

test("à la première visite, on cherche sa zone, on la confirme et Ezo s'en souvient", async ({
  page,
}) => {
  await page.goto("/");
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();

  await findSearch(page).fill("Bè-Kpota");
  await page.getByRole("button", { name: "Bè-Kpota" }).click();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  await confirmZone(page);
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();

  await page.reload();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
  await expect(findTitle(page, "Définissez votre zone")).toBeHidden();
});

const findResults = (page: Page) =>
  page.getByRole("list", { name: "Zones trouvées" }).getByRole("button");

for (const [query, name] of [
  ["be kpota", "Bè-Kpota"],
  ["NTIFAFAKOME", "N’tifafakomé"],
  ["n'tifafa", "N’tifafakomé"],
  [" agoe  nyive ", "Agoè-Nyivé"],
  ["tone", "Tône"],
] as const) {
  test(`la recherche « ${query} » trouve ${name}`, async ({ page }) => {
    await page.goto("/");
    await findSearch(page).fill(query);

    await expect(findResults(page).first()).toContainText(name);
  });
}

test("la recherche distingue les noms proches par leur endroit", async ({
  page,
}) => {
  await page.goto("/");
  await findSearch(page).fill("sanguera");
  await expect(findResults(page)).toHaveText([
    /^Sanguéra \(Lomé\).*Lomé, Golfe$/,
    /^Zanguéra.*Agoè-Nyivé$/,
  ]);

  await findSearch(page).fill("zanguera");
  await expect(findResults(page)).toHaveText([/^Zanguéra/, /^Sanguéra/]);

  await findSearch(page).fill("amoutive");
  await expect(findResults(page)).toHaveText([
    /^Amoutivé.*Lomé, Golfe$/,
    /^Amoutivé \(périphérie\)Golfe$/,
  ]);
});

test("une recherche par préfecture donne ses zones", async ({ page }) => {
  await page.goto("/");
  await findSearch(page).fill("agoe-nyive");

  await expect(findResults(page)).toHaveCount(12);
  await expect(findResults(page).first()).toContainText("Agoè-Nyivé");

  // Le mot « préfecture », affiché partout, ne doit pas tout faire remonter.
  await findSearch(page).fill("prefecture");
  await expect(findResults(page)).toHaveCount(0);
});

test("une recherche sans résultat propose une suite", async ({ page }) => {
  await page.goto("/");
  await findSearch(page).fill("xyz");
  await expect(page.getByText("Aucune zone trouvée")).toBeVisible();

  await findSearch(page).fill("-");
  await expect(page.getByText("Aucune zone trouvée")).toBeHidden();
  await expect(findResults(page)).toHaveCount(0);
});

const UNIVERSITY = { latitude: 6.1725, longitude: 1.2135 };
const KARA = { latitude: 9.551, longitude: 1.186 };
/** Dans un vide de la commune de Lomé, à moins de 500 m d'un quartier. */
const BETWEEN_ZONES = { latitude: 6.199466, longitude: 1.204845 };
const AT_SEA = { latitude: 6.09, longitude: 1.2 };
const ACCRA = { latitude: 5.6037, longitude: -0.187 };

const findLocateButton = (page: Page) =>
  page.getByRole("button", { name: "Utiliser ma position" });

async function allowPosition(page: Page, position: typeof KARA) {
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation(position);
}

test("la position trouve la zone sans quitter le téléphone", async ({
  page,
}) => {
  await allowPosition(page, UNIVERSITY);
  await page.goto("/");
  await expect(page.getByRole("application")).toBeVisible();
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  await findLocateButton(page).click();
  await expect(findTitle(page, "Université de Lomé")).toBeVisible();
  await confirmZone(page);
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
  // L'état des zones est demandé en bloc : rien n'indique laquelle est choisie.
  await expect
    .poll(() => requests.map((url) => new URL(url)))
    .toEqual([
      expect.objectContaining({ pathname: "/v1/zones/status", search: "" }),
    ]);
});

test("une position dans une préfecture verrouillée la propose", async ({
  page,
}) => {
  await allowPosition(page, KARA);
  await page.goto("/");
  await findLocateButton(page).click();

  await expect(findTitle(page, "Kozah")).toBeVisible();
  await expect(page.getByText("Pas encore ouvert").first()).toBeVisible();
});

test("une position entre deux zones de Lomé propose la plus proche, à confirmer", async ({
  page,
}) => {
  await allowPosition(page, BETWEEN_ZONES);
  await page.goto("/");
  await findLocateButton(page).click();

  await expect(page.getByRole("alert")).toContainText(
    "Vous êtes juste à côté d’une zone",
  );
  await page.getByRole("button", { name: "Voir Cacaveli" }).click();
  await expect(findTitle(page, "Cacaveli")).toBeFocused();
  await confirmZone(page);
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
});

test("une position en mer, à plus de 500 m d'une zone, n'en propose aucune", async ({
  page,
}) => {
  await allowPosition(page, AT_SEA);
  await page.goto("/");
  await findLocateButton(page).click();

  await expect(page.getByRole("alert")).toContainText(
    "Vous êtes en dehors des zones d’Ezo",
  );
  await expect(
    page.getByRole("button", { name: /^Voir (?!tout)/ }),
  ).toHaveCount(0);
});

async function expectOtherChoices(page: Page) {
  await expect(findLocateButton(page)).toBeEnabled();
  await findSearch(page).fill("kozah");
  await findResults(page).click();
  await expect(findTitle(page, "Kozah")).toBeVisible();
}

test("une position hors du Togo est expliquée", async ({ page }) => {
  await allowPosition(page, ACCRA);
  await page.goto("/");
  await findLocateButton(page).click();

  await expect(page.getByRole("alert")).toContainText(
    "Vous êtes en dehors des zones d’Ezo",
  );
  await expectOtherChoices(page);
});

test("un refus de localisation est expliqué", async ({ page }) => {
  await page.goto("/");
  await findLocateButton(page).click();

  await expect(page.getByRole("alert")).toContainText(
    "Localisation non autorisée",
  );
  await expectOtherChoices(page);
});

for (const [reason, code] of [
  ["introuvable", 2],
  ["trop longue à trouver", 3],
] as const) {
  test(`une position ${reason} est expliquée`, async ({ page }) => {
    await page.addInitScript((errorCode) => {
      navigator.geolocation.getCurrentPosition = (_onSuccess, onError) => {
        onError?.({ code: errorCode } as GeolocationPositionError);
      };
    }, code);
    await page.goto("/");
    await findLocateButton(page).click();

    await expect(page.getByRole("alert")).toContainText("Position introuvable");
    await expectOtherChoices(page);
  });
}

test("une position qui arrive trop tard ne remplace pas le choix fait", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (onSuccess) => {
      addEventListener("late-position", () => {
        onSuccess({
          coords: { latitude: 9.551, longitude: 1.186 },
        } as GeolocationPosition);
      });
    };
  });
  await page.goto("/");
  await findLocateButton(page).click();
  await expect(
    page.getByRole("button", { name: "Recherche de votre position…" }),
  ).toBeVisible();
  await findSearch(page).fill("kpota");
  await findResults(page).first().click();
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();

  await page.evaluate(() => dispatchEvent(new Event("late-position")));
  await page.waitForTimeout(200);
  await expect(findTitle(page, "Bè-Kpota")).toBeVisible();
});

const findMap = (page: Page) => page.getByRole("application");

const findMarker = (page: Page, name: string) =>
  page.getByRole("img", { name: `Ma zone : ${name}` });

async function openMap(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(findMap(page).getByText("Lomé-2")).toBeVisible();
}

/** L'endroit où un nom est écrit sur la carte. */
async function locateName(page: Page, name: string) {
  const box = await findMap(page)
    .getByText(name, { exact: true })
    .boundingBox();
  if (!box) {
    throw new Error("Ce nom n'est pas affiché");
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function touchMap(
  page: Page,
  { name, hasTouch }: { name: string; hasTouch: boolean },
) {
  const { x, y } = await locateName(page, name);
  await (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}

test("on touche sa zone sur la carte, puis on la confirme", async ({
  page,
  hasTouch,
}) => {
  await openMap(page);
  await touchMap(page, { name: "Lomé-2", hasTouch });
  await expect(findTitle(page, "Lomé-2")).toBeVisible();

  await touchMap(page, { name: "Hédzranawoé", hasTouch });
  await expect(findTitle(page, "Hédzranawoé")).toBeVisible();
  await confirmZone(page);

  await expect(findMarker(page, "Hédzranawoé")).toBeInViewport();
  // Une fois la zone définie, toucher la carte ne la change pas.
  await touchZone(page, { id: "z035", hasTouch });
  await expect(findTitle(page, "Lomé-2")).toBeVisible();
  await expect(findMarker(page, "Hédzranawoé")).toBeAttached();
});

test("déplacer la carte ne choisit pas de zone", async ({ page }) => {
  await openMap(page);
  const { x, y } = await locateName(page, "Lomé-2");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 40, y, { steps: 4 });
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();

  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();
});

test("une préfecture verrouillée peut devenir ma zone", async ({
  page,
  hasTouch,
}) => {
  await openMap(page);
  await page.getByRole("button", { name: "Voir tout le Togo" }).click();
  await expect(findMap(page).getByText("Blitta")).toBeInViewport();
  await touchMap(page, { name: "Blitta", hasTouch });
  await confirmZone(page);
  await page.reload();

  await expect(findTitle(page, "Blitta")).toBeVisible();
  await expect(page.getByText("Pas encore ouvert").first()).toBeVisible();
  await expect(findMarker(page, "Blitta")).toBeInViewport();
});

test("on change de zone, ou on garde la sienne", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("ezo.home-zone", "z048");
  });
  await page.goto("/");
  await expect(findMarker(page, "Bassadji")).toBeInViewport();

  await page.getByRole("button", { name: "Changer de zone" }).click();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(findTitle(page, "Bassadji")).toBeVisible();

  await page.getByRole("button", { name: "Changer de zone" }).click();
  await findSearch(page).fill("baguida");
  await findResults(page).click();
  await expect(findMarker(page, "Bassadji")).toBeAttached();
  await confirmZone(page);
  await expect(findMarker(page, "Baguida")).toBeInViewport();
  await expect(findMarker(page, "Bassadji")).toHaveCount(0);
});

test("la première visite n'a pas d'autre issue que définir sa zone", async ({
  page,
}) => {
  await page.goto("/");
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();

  await expect(page.getByRole("button", { name: "Retour" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /tard/i })).toHaveCount(0);
});

test("une zone enregistrée mais inconnue est redemandée", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("ezo.home-zone", '{"id":"z999"}');
  });
  await page.goto("/");

  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();
});

test("sans stockage, la zone est gardée le temps de la visite", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("Bloqué", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await findSearch(page).fill("baguida");
  await findResults(page).click();
  await confirmZone(page);
  await expect(findTitle(page, "Baguida")).toBeVisible();
  await expect(findMarker(page, "Baguida")).toBeInViewport();

  await page.getByRole("button", { name: "Changer de zone" }).click();
  await page.getByRole("button", { name: "Retour" }).click();
  await expect(findTitle(page, "Baguida")).toBeVisible();
});

test("tout le parcours se fait au clavier, sans la carte", async ({ page }) => {
  await page.goto("/");
  await expect(findTitle(page, "Définissez votre zone")).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(findSearch(page)).toBeFocused();

  await page.keyboard.type("amoutive");
  await page.keyboard.press("Enter");
  await expect(findResults(page).first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(findTitle(page, "Amoutivé (périphérie)")).toBeFocused();

  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
  await expect(findTitle(page, "Amoutivé (périphérie)")).toBeFocused();
});

test("avant le choix, aucun état n'est affiché ni demandé", async ({
  page,
}) => {
  const apiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/v1")) {
      apiRequests.push(request.url());
    }
  });
  await openMap(page);
  await page.waitForLoadState("networkidle");

  expect(apiRequests).toEqual([]);
  await expect(
    page
      .getByText(/coupure (probable|à confirmer)|électricité|information/i)
      .filter({ visible: true }),
  ).toHaveCount(0);
});

test("sur téléphone, la recherche garde ses résultats au-dessus du clavier", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Le clavier virtuel ne concerne que le téléphone");
  await page.goto("/");
  await findSearch(page).tap();
  await findSearch(page).fill("zanguera");

  // Un clavier virtuel couvre environ la moitié basse de l'écran.
  const height = page.viewportSize()?.height ?? 0;
  const box = await findResults(page).first().boundingBox();
  expect((box?.y ?? height) + (box?.height ?? 0)).toBeLessThan(height / 2);

  await page.getByRole("button", { name: "Masquer le panneau" }).tap();
  await expect(findMap(page).getByText("Lomé-2")).toBeInViewport();
});

const findOutagesTab = (page: Page) =>
  page.getByRole("tab", { name: "En ce moment" });

const findLookButton = (page: Page) =>
  page.getByRole("button", { name: "Rechercher une zone" });

async function lookForZone(page: Page) {
  await findOutagesTab(page).click();
  await findLookButton(page).click();
}

const findVisitSearch = (page: Page) =>
  page.getByRole("searchbox", { name: "Quartier ou préfecture" });

async function expectHomeZoneKept(page: Page) {
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: false }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "C’est ma zone" })).toHaveCount(
    0,
  );
  await expect(findMarker(page, "Bassadji")).toBeAttached();
  await page.getByRole("tab", { name: "Ma zone" }).click();
  await expect(findTitle(page, "Bassadji")).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Ma zone", selected: true }),
  ).toBeVisible();
}

test("on consulte une autre zone par la recherche, au clavier, sans changer la sienne", async ({
  page,
}) => {
  await openWithHomeZone(page, "z048");
  await findOutagesTab(page).click();
  await findLookButton(page).focus();
  await page.keyboard.press("Enter");

  // Le champ est prêt : il reste à écrire et à choisir.
  await expect(findVisitSearch(page)).toBeFocused();
  await page.keyboard.type("be kpota");
  await page.keyboard.press("Enter");
  await expect(findResults(page).first()).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(findTitle(page, "Bè-Kpota")).toBeFocused();
  await expect(page.getByText("Pas de coupure signalée").first()).toBeVisible();
  await expectHomeZoneKept(page);
});

test("on consulte la zone où l'on se trouve, sans changer la sienne", async ({
  page,
}) => {
  await allowPosition(page, UNIVERSITY);
  await openWithHomeZone(page, "z048");
  await lookForZone(page);
  await findLocateButton(page).click();

  await expect(findTitle(page, "Université de Lomé")).toBeFocused();
  await expectHomeZoneKept(page);
});

test("on passe d'une autre zone à une troisième, ou on revient sans choisir", async ({
  page,
}) => {
  await openWithHomeZone(page, "z048");
  await lookForZone(page);
  await findVisitSearch(page).fill("kozah");
  await findResults(page).click();
  await expect(findTitle(page, "Kozah")).toBeVisible();
  await lookForZone(page);
  await findVisitSearch(page).fill("baguida");
  await findResults(page).click();
  await expect(findTitle(page, "Baguida")).toBeVisible();

  await lookForZone(page);
  await expectHomeZoneKept(page);
});

test("en cherchant une autre zone, toucher la carte ouvre sa fiche", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Sur téléphone, la recherche couvre la carte");
  await openWithHomeZone(page, "z048");
  await lookForZone(page);
  await page.locator('[data-zone-id="z047"]').click();

  await expect(findTitle(page, "Amoutivé")).toBeVisible();
  await expectHomeZoneKept(page);
});

for (const [name, zoneId, zoneName, key] of [
  ["Lomé", "z048", "Bassadji", "ArrowUp"],
  ["Kara", "p12", "Kozah", "ArrowDown"],
] as const) {
  test(`après avoir déplacé la carte, on revient à sa zone à ${name}`, async ({
    page,
  }) => {
    await openWithHomeZone(page, zoneId);
    const marker = findMarker(page, zoneName);
    await expect(marker).toBeInViewport();
    const before = await marker.boundingBox();
    await findMap(page).focus();
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press(key);
    }
    await expect(marker).not.toBeInViewport();

    await page
      .getByRole("button", { name: "Voir Ma zone sur la carte" })
      .click();
    await expect(marker).toBeInViewport();
    expect(await marker.boundingBox()).toEqual(before);
  });
}

test("sans zone définie, la carte ne propose pas d'y revenir", async ({
  page,
}) => {
  await openMap(page);

  await expect(
    page.getByRole("button", { name: "Voir Ma zone sur la carte" }),
  ).toHaveCount(0);
});

test("le bouton de position de la carte change sa zone", async ({ page }) => {
  await openWithHomeZone(page, "z048");
  await allowPosition(page, UNIVERSITY);
  await page.getByRole("button", { name: "Utiliser ma position" }).click();

  await expect(findTitle(page, "Université de Lomé")).toBeVisible();
  await confirmZone(page);
  await expect(findTitle(page, "Université de Lomé")).toBeVisible();
});

test("un refus de position demandée sur la carte s'explique, puis on réessaie", async ({
  page,
}) => {
  await openWithHomeZone(page, "z048");
  await findLocateButton(page).click();
  await expect(page.getByRole("alert")).toContainText(
    "Localisation non autorisée",
  );

  await allowPosition(page, UNIVERSITY);
  await findLocateButton(page).click();
  await expect(findTitle(page, "Université de Lomé")).toBeVisible();
});
