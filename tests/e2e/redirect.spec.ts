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

test("/ n'affiche jamais la page de secours avant la redirection", async ({
  page,
}) => {
  // 204 : le navigateur reste sur `/`, ce qu'il affiche en attendant l'accueil devient observable.
  await page.route(/\/(fr|en)\/$/, (route) => route.fulfill({ status: 204 }));
  const requested = page.waitForRequest(/\/(fr|en)\/$/);
  await page.goto("/", { waitUntil: "commit" });
  await requested;
  // La redirection peut partir avant même que <body> existe.
  expect(await page.evaluate(() => document.body?.innerText ?? "")).toBe("");
});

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
