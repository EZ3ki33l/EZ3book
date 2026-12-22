import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const langs = ["fr", "en"];
const STYLE_ATTR = /<[^>]+\sstyle=/i;

test.describe("mouvement réduit", () => {
  test.use({ reducedMotion: "reduce" });

  for (const lang of langs) {
    test(`${lang}/ : aucune violation axe serious ou critical`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      const { violations } = await new AxeBuilder({ page }).analyze();
      const bad = violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(bad).toEqual([]);
    });

    test(`${lang}/ : pas de défilement horizontal à 360 px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(`/${lang}/`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test(`${lang}/ : tous les <pre> ASCII sont aria-hidden`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      await expect(page.locator("pre")).not.toHaveCount(0);
      await expect(page.locator("pre:not([aria-hidden='true'])")).toHaveCount(
        0,
      );
    });

    test(`${lang}/ : le premier Tab atteint le lien d'évitement`, async ({
      page,
    }) => {
      await page.goto(`/${lang}/`);
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAttribute("href", "#contenu");
    });

    test(`${lang}/ : intro absente`, async ({ page }) => {
      await page.goto(`/${lang}/`);
      await expect(page.locator(".intro")).toHaveCount(0);
    });
  }
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("intro masquée par le CSS seul, contenu lisible", async ({ page }) => {
    await page.goto("/fr/");
    await expect(page.locator(".intro")).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();
  });
});

test("intro avec JavaScript : passable au clic", async ({ page }) => {
  await page.goto("/fr/");
  await expect(page.locator(".intro")).toBeVisible();
  await page.locator(".intro").click();
  await expect(page.locator(".intro")).toHaveCount(0);
});

// Le JavaScript de React est bloqué : seul le petit script de décision peut cacher l'intro avant le premier affichage.
test("intro déjà vue : cachée dès le premier affichage, sans attendre React", async ({
  page,
}) => {
  await page.route("**/_next/**/*.js", (route) => route.abort());
  await page.addInitScript(() => sessionStorage.setItem("intro-seen", "1"));
  await page.goto("/fr/");
  const display = await page
    .locator(".intro")
    .evaluate((el) => getComputedStyle(el).display);
  expect(display).toBe("none");
});

test("première visite : l'intro recouvre la page dès le premier affichage", async ({
  page,
}) => {
  await page.route("**/_next/**/*.js", (route) => route.abort());
  await page.goto("/fr/");
  await expect(page.locator(".intro")).toBeVisible({ timeout: 500 });
});

// Plus court que l'animation (1,2 s) : une intro rejouée ne peut pas disparaître d'elle-même à temps.
const SHORT = 800;

test("intro jouée une seule fois : ni lien, ni rechargement, ni changement de langue", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  await expect(page.locator(".intro")).toHaveCount(0);

  await page.getByRole("link", { name: "projets", exact: true }).click();
  await expect(page.locator("#projets")).toBeFocused();
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: SHORT });

  // La langue change, la section reste : /fr/ (sur Projets) -> /en/#projets.
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/#projets$/);
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: SHORT });

  await page.reload();
  await expect(page.locator(".intro")).toHaveCount(0, { timeout: SHORT });
});

for (const lang of langs) {
  test(`${lang}/ : le HTML servi n'a aucun attribut style`, async ({
    request,
  }) => {
    const html = await (await request.get(`/${lang}/`)).text();
    expect(html).not.toMatch(STYLE_ATTR);
  });
}

test("404.html : bilingue et sans attribut style", () => {
  const html = readFileSync("out/404.html", "utf8");
  expect(html).not.toMatch(STYLE_ATTR);
  expect(html).toContain("Cette page n'existe pas");
  expect(html).toContain("This page doesn't exist");
});
