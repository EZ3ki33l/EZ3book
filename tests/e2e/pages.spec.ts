import { expect, test } from "@playwright/test";

// Les rubriques sont des sections de l'accueil : deux pages par langue.
const PATHS = ["", "confidentialite/"];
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
      // Liens externes : nouvel onglet, sans accès de la page ouverte à celle-ci.
      for (const { rel, target } of await page
        .locator("main a[href^='http']")
        .evaluateAll((as) =>
          as.map((a) => ({
            rel: a.getAttribute("rel"),
            target: a.getAttribute("target"),
          })),
        )) {
        expect(rel).toContain("noopener");
        expect(rel).toContain("noreferrer");
        expect(target).toBe("_blank");
      }
      expect(foreign).toEqual([]);
    });
  }
}

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/fr/ : la liste des dépôts reste lisible", async ({ page }) => {
    await page.goto("/fr/");
    await expect(page.getByText("todo-list").first()).toBeVisible();
  });
});
