import { expect, test } from "@playwright/test";

const PATHS = [
  "",
  "projets/",
  "sites/",
  "certifications/",
  "a-propos/",
  "securite/",
  "contact/",
  "confidentialite/",
];
const ORIGIN = "http://127.0.0.1:4173";

for (const lang of ["fr", "en"]) {
  for (const path of PATHS) {
    const url = `/${lang}/${path}`;

    test(`${url} : 200, un seul h1, liens externes sûrs, aucun domaine tiers`, async ({
      page,
    }) => {
      const foreign: string[] = [];
      page.on("request", (r) => {
        if (/^https?:/.test(r.url()) && !r.url().startsWith(ORIGIN))
          foreign.push(r.url());
      });
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      for (const rel of await page
        .locator("main a[href^='http']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("rel")))) {
        expect(rel).toContain("noopener");
        expect(rel).toContain("noreferrer");
      }
      expect(foreign).toEqual([]);
    });
  }
}

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/fr/projets/ reste lisible", async ({ page }) => {
    await page.goto("/fr/projets/");
    await expect(page.getByText("todo-list").first()).toBeVisible();
  });
});
