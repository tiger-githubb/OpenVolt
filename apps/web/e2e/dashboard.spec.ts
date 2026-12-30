import {
  type DetailedReport,
  type DetailedReportPage,
  suspensionChangeSchema,
  visibilityChangeSchema,
} from "@openvolt/core/admin";
import { expect, type Page, test } from "@playwright/test";

import { buildStatusList, minutesAgo } from "./simulated-api";

const DASHBOARD_PATH = "/tableau-de-bord";

function buildReport(values: Partial<DetailedReport>): DetailedReport {
  return {
    id: 1,
    zoneId: "z044",
    answer: "outage",
    observedAt: minutesAgo(6),
    receivedAt: minutesAgo(6),
    consideration: "counted",
    isHidden: false,
    shortPhoneCode: "a1b2c3",
    ...values,
  };
}

const FIRST_PAGE: DetailedReportPage = {
  reports: [
    buildReport({ id: 9 }),
    buildReport({
      id: 8,
      zoneId: "z001",
      answer: "power",
      consideration: "late",
      observedAt: minutesAgo(240),
      receivedAt: minutesAgo(12),
      shortPhoneCode: null,
    }),
    buildReport({ id: 7, consideration: "replaced" }),
  ],
  nextBefore: 7,
};

type Access = "open" | "unauthorized" | "forbidden" | "broken";

const REFUSALS = { unauthorized: 401, forbidden: 403, broken: 500 };

/** L'API vue par un mainteneur. L'accès peut changer pendant le parcours. */
async function simulateDashboard(
  page: Page,
  initial: Access,
  firstPage = FIRST_PAGE,
) {
  const server = { access: initial, isSuspended: false, actions: 0 };
  let reports = firstPage.reports;
  const applyAction = (path: string, content: unknown) => {
    server.actions += 1;
    if (path === "/v1/admin/suspension") {
      const change = suspensionChangeSchema.parse(content);
      server.isSuspended = change.areReportsSuspended;
      return;
    }
    const { isHidden } = visibilityChangeSchema.parse(content);
    reports = reports.map((report) =>
      path === `/v1/admin/reports/${report.id}/visibility`
        ? { ...report, isHidden }
        : report,
    );
  };
  await page.route("**/v1/admin/**", (route) => {
    const { access } = server;
    if (access !== "open") {
      return route.fulfill({
        status: REFUSALS[access],
        json: { error: { code: access, message: "Refus" } },
      });
    }
    const url = new URL(route.request().url());
    const isAction = route.request().method() === "PUT";
    if (isAction) {
      applyAction(url.pathname, route.request().postDataJSON());
    }
    if (isAction || url.pathname === "/v1/admin/zones/status") {
      const isFirstHidden = reports[0]?.isHidden ?? false;
      return route.fulfill({
        json: buildStatusList(
          {
            z044: {
              state: isFirstHidden ? "outage_unconfirmed" : "outage_likely",
              shade: 1,
              outage: {
                count: isFirstHidden ? 2 : 3,
                lastObservedAt: minutesAgo(6),
              },
            },
          },
          { areReportsSuspended: server.isSuspended },
        ),
      });
    }
    const older = [buildReport({ id: 2, zoneId: "z061" })];
    return route.fulfill({
      json: url.searchParams.has("before")
        ? { reports: older, nextBefore: null }
        : { ...firstPage, reports },
    });
  });
  await page.route("**/v1/auth/logout", (route) => {
    server.access = "unauthorized";
    return route.fulfill({ status: 204 });
  });
  return server;
}

const findReports = (page: Page) =>
  page.getByRole("list", { name: "Derniers signalements" });
const findSignIn = (page: Page) =>
  page.getByRole("link", { name: "Se connecter avec GitHub" });

test("un mainteneur voit les derniers signalements et l'état des zones", async ({
  page,
}) => {
  await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);

  const rows = findReports(page).getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Bè-Kpota");
  await expect(rows.nth(0)).toContainText("Pas de courant");
  await expect(rows.nth(0)).toContainText(/Reçu il y a 6\smin/);
  await expect(rows.nth(0)).toContainText("Compté");
  await expect(rows.nth(0)).toContainText("Téléphone a1b2c3…");
  await expect(rows.nth(1)).toContainText("Tardif");
  await expect(rows.nth(1)).toContainText(/constaté il y a 4\sh/);
  await expect(rows.nth(1)).toContainText("Code du téléphone effacé");
  await expect(rows.nth(2)).toContainText("Remplacé");

  const zone = page
    .getByRole("list", { name: "État des zones" })
    .getByRole("listitem");
  await expect(zone).toHaveCount(1);
  await expect(zone).toContainText("Coupure probable");
  await expect(zone).toContainText(/3\sréponses/);
  await expect(page.getByText(/Aucune information\s: 106 zones/)).toBeVisible();
});

test("les signalements précédents s'ajoutent à la liste", async ({ page }) => {
  await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  const more = page.getByRole("button", {
    name: "Afficher les signalements précédents",
  });
  await more.click();

  await expect(findReports(page).getByRole("listitem")).toHaveCount(4);
  await expect(more).toBeHidden();
});

test("une base sans signalement est expliquée", async ({ page }) => {
  await simulateDashboard(page, "open", { reports: [], nextBefore: null });
  await page.goto(DASHBOARD_PATH);

  await expect(
    page.getByText("Aucun signalement pour le moment."),
  ).toBeVisible();
});

test("sans connexion, la page ne montre que le lien vers GitHub", async ({
  page,
}) => {
  await simulateDashboard(page, "unauthorized");
  await page.goto(DASHBOARD_PATH);

  await expect(findSignIn(page)).toHaveAttribute("href", "/v1/auth/github");
  await expect(findReports(page)).toBeHidden();
});

for (const [reason, message] of [
  ["refused", "Ce compte n’a pas accès au tableau de bord"],
  ["failed", "La connexion n’a pas abouti"],
  ["unavailable", "La connexion n’est pas disponible"],
]) {
  test(`une connexion « ${reason} » est expliquée`, async ({ page }) => {
    await simulateDashboard(page, "unauthorized");
    await page.goto(`${DASHBOARD_PATH}#${reason}`);

    await expect(page.getByRole("alert")).toContainText(message ?? "");
    await expect(findSignIn(page)).toBeVisible();
  });
}

test("masquer un signalement montre aussitôt l'effet, puis se défait", async ({
  page,
}) => {
  await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  const row = findReports(page).getByRole("listitem").first();
  const zone = page
    .getByRole("list", { name: "État des zones" })
    .getByRole("listitem");
  const hide = row.getByRole("button", {
    name: /^Masquer le signalement de Bè-Kpota/,
  });
  await hide.focus();
  await page.keyboard.press("Enter");

  await expect(row.getByText("Masqué", { exact: true })).toBeVisible();
  await expect(row.getByText("Compté")).toBeHidden();
  await expect(row.getByRole("status")).toContainText(
    "dans une minute au plus",
  );
  await expect(zone).toContainText(/2\sréponses/);
  const restore = row.getByRole("button", { name: /^Rétablir le signalement/ });
  await expect(restore).toBeFocused();

  await restore.click();
  await expect(row.getByText("Compté")).toBeVisible();
  await expect(row.getByRole("status")).toContainText("Signalement rétabli");
  await expect(zone).toContainText(/3\sréponses/);
});

test("un signalement remplacé reste indiqué comme tel une fois masqué", async ({
  page,
}) => {
  await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  const row = findReports(page).getByRole("listitem").nth(2);
  await row.getByRole("button", { name: /^Masquer/ }).click();

  await expect(row.getByText("Masqué", { exact: true })).toBeVisible();
  await expect(row.getByText("Remplacé")).toBeVisible();
});

test("suspendre demande une confirmation, que l'on peut annuler", async ({
  page,
}) => {
  const server = await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  const suspend = page.getByRole("button", {
    name: "Suspendre tous les signalements",
  });
  const dialog = page.getByRole("alertdialog", {
    name: /^Suspendre tous les signalements/,
  });
  await expect(
    page.getByRole("heading", { name: "Les signalements sont ouverts" }),
  ).toBeVisible();

  await suspend.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toContainText("La carte restera consultable");
  await expect(dialog.getByRole("button", { name: "Annuler" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(suspend).toBeFocused();

  await suspend.click();
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await expect(dialog).toBeHidden();
  await expect(suspend).toBeFocused();
  expect(server.actions).toBe(0);
});

test("suspendre puis reprendre change l'état affiché en haut", async ({
  page,
}) => {
  const server = await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  await page
    .getByRole("button", { name: "Suspendre tous les signalements" })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Suspendre", exact: true })
    .click();

  const suspended = page.getByRole("heading", {
    name: "Les signalements sont suspendus",
  });
  await expect(suspended).toBeVisible();
  const resume = page.getByRole("button", { name: "Reprendre" });
  await expect(resume).toBeFocused();
  expect(server.isSuspended).toBe(true);
  await page.reload();
  await expect(suspended).toBeVisible();

  await resume.click();
  await expect(
    page.getByRole("heading", { name: "Les signalements sont ouverts" }),
  ).toBeVisible();
  expect(server.isSuspended).toBe(false);
});

test("une suspension qui échoue ne s'affiche pas comme faite", async ({
  page,
}) => {
  const server = await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  await page
    .getByRole("button", { name: "Suspendre tous les signalements" })
    .click();
  server.access = "broken";
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Suspendre", exact: true })
    .click();

  await expect(page.getByRole("alert")).toContainText("n’a pas abouti");
  await expect(
    page.getByRole("heading", { name: "Les signalements sont ouverts" }),
  ).toBeVisible();
});

test("se déconnecter retire les données de l'écran", async ({ page }) => {
  await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  await expect(findReports(page)).toBeVisible();
  await page.getByRole("button", { name: "Se déconnecter" }).click();

  await expect(findSignIn(page)).toBeVisible();
  await expect(page.getByText("Bè-Kpota")).toBeHidden();
});

test("une personne retirée de la liste perd les données à l'action suivante", async ({
  page,
}) => {
  const server = await simulateDashboard(page, "open");
  await page.goto(DASHBOARD_PATH);
  await expect(findReports(page)).toBeVisible();
  server.access = "forbidden";
  await page.getByRole("button", { name: "Actualiser" }).click();

  await expect(page.getByRole("alert")).toContainText("n’a pas accès");
  await expect(findReports(page)).toBeHidden();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(findSignIn(page)).toBeVisible();
});

test("une panne se distingue d'un refus, et garde les données déjà lues", async ({
  page,
}) => {
  const server = await simulateDashboard(page, "broken");
  await page.goto(DASHBOARD_PATH);
  await expect(page.getByRole("alert")).toContainText("pas pu être chargé");
  server.access = "open";
  await page.getByRole("button", { name: "Réessayer" }).click();
  await expect(findReports(page)).toBeVisible();

  server.access = "broken";
  await page.getByRole("button", { name: "Actualiser" }).click();
  await expect(page.getByRole("alert")).toContainText("n’a pas abouti");
  await expect(findReports(page)).toBeVisible();
});

test("la page est protégée par la vraie API et reste hors des moteurs", async ({
  page,
  request,
}) => {
  const html = await (await request.get(DASHBOARD_PATH)).text();
  expect(html).toContain('content="noindex, nofollow"');
  expect((await request.get("/v1/admin/reports")).status()).toBe(401);

  await page.goto(DASHBOARD_PATH);
  await expect(findSignIn(page)).toBeVisible();
});

test("la page des habitants ne charge ni ne cite le tableau de bord", async ({
  page,
}) => {
  const scripts: string[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".js")) {
      scripts.push(response.url());
    }
  });
  await page.goto("/", { waitUntil: "networkidle" });

  expect(scripts.length).toBeGreaterThan(0);
  for (const url of scripts) {
    const code = await (await page.request.get(url)).text();
    expect(code).not.toContain("Derniers signalements");
    expect(code).not.toContain("shortPhoneCode");
  }
  expect(await page.content()).not.toContain(DASHBOARD_PATH);
});
