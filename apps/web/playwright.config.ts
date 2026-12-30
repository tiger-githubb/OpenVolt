import { defineConfig, devices } from "@playwright/test";

// Un autre port permet de tester deux copies du dépôt en même temps.
const port = process.env.PREVIEW_PORT ?? "8790";
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "telephone", use: { ...devices["Pixel 7"] } },
    { name: "ordinateur", use: { ...devices["Desktop Chrome"] } },
  ],
  // Le site compilé est servi par le vrai Worker, comme en ligne.
  webServer: {
    command: `npx wrangler dev --port ${port}`,
    cwd: "../api",
    url: `${baseURL}/health`,
    reuseExistingServer: !process.env.CI,
  },
});
