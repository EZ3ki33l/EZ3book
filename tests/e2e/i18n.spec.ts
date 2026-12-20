import { expect, test } from "@playwright/test";

for (const lang of ["fr", "en"]) {
  test(`${lang}/ : <html lang> et liens hreflang croisés`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    for (const other of ["fr", "en"]) {
      const link = page.locator(`link[rel="alternate"][hreflang="${other}"]`);
      await expect(link).toHaveCount(1);
      await expect(link).toHaveAttribute("href", new RegExp(`/${other}/$`));
    }
  });
}
