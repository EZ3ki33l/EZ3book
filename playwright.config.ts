import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/infra/global-setup.ts",
  use: { baseURL: "http://127.0.0.1:4173" },
  projects: [
    {
      name: "chromium",
      testMatch: "e2e/**/*.spec.ts",
      // Ces tests exigent les en-têtes de nginx : ils tournent dans le projet « nginx ».
      testIgnore: "**/csp.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "nginx",
      testMatch: ["infra/*.spec.ts", "e2e/csp.spec.ts"],
      use: {
        ...devices["Desktop Chrome"],
        baseURL: "https://127.0.0.1:4174",
        ignoreHTTPSErrors: true,
      },
    },
  ],
  webServer: [
    {
      command: "node scripts/serve-out.ts",
      url: "http://127.0.0.1:4173/fr/",
      reuseExistingServer: false,
    },
    {
      // Faux webhook Discord et service de contact réel.
      command: "node scripts/fake-webhook.ts",
      url: "http://127.0.0.1:4175/received",
      reuseExistingServer: false,
    },
  ],
});
