import { expect, test } from "@playwright/test";

const cases = [
  ["en-GB", "/en/"],
  ["en-US", "/en/"],
  ["fr-CA", "/fr/"],
  ["de-DE", "/fr/"],
] as const;

for (const [locale, target] of cases) {
  test.describe(`navigateur en ${locale}`, () => {
    test.use({ locale });
    test(`/ redirige vers ${target}`, async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(new RegExp(`${target}$`));
    });
  });
}

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/ propose les deux langues", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Français" })).toHaveAttribute(
      "href",
      "/fr/",
    );
    await expect(page.getByRole("link", { name: "English" })).toHaveAttribute(
      "href",
      "/en/",
    );
  });
});
