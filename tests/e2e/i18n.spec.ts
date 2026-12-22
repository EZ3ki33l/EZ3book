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

test("switch Fr / En : glitch au clic, puis la page change de langue", async ({
  page,
}) => {
  await page.goto("/fr/confidentialite/");
  const link = page.locator(".lang-switch");
  await expect(link.locator("[data-on]")).toHaveText("Fr");
  await page.evaluate(() =>
    addEventListener("animationstart", (event) => {
      if (event.animationName === "lang-glitch")
        sessionStorage.setItem("glitch", "1");
    }),
  );
  await link.click();
  await expect(page).toHaveURL(/\/en\/confidentialite\/$/);
  await expect(link.locator("[data-on]")).toHaveText("En");
  expect(await page.evaluate(() => sessionStorage.getItem("glitch"))).toBe("1");
});

test.describe("animations réduites", () => {
  test.use({ reducedMotion: "reduce" });
  test("le switch change de langue sans glitch", async ({ page }) => {
    await page.goto("/en/");
    await page.locator(".lang-switch").click();
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});

test("téléphone étroit : le switch reste sur la ligne du logo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/fr/");
  const link = (await page.locator(".lang-switch").boundingBox())!;
  const nav = (await page.locator("header nav").boundingBox())!;
  const logo = (await page.locator(".logo-small").boundingBox())!;
  expect(link.y + link.height).toBeLessThanOrEqual(nav.y);
  expect(link.x).toBeGreaterThanOrEqual(logo.x + logo.width);
  expect(link.x + link.width).toBeLessThanOrEqual(320);
});
