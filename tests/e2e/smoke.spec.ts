import { expect, test } from "@playwright/test";

for (const lang of ["fr", "en"]) {
  test(`${lang}/ répond 200 avec un seul h1`, async ({ page }) => {
    const response = await page.goto(`/${lang}/`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
  });
}
