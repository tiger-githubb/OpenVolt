import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:8790";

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
    command: "node --run preview",
    cwd: "../api",
    url: `${baseURL}/health`,
    reuseExistingServer: !process.env.CI,
  },
});
