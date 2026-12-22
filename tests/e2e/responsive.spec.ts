import { expect, test } from "@playwright/test";

// Taille de la racine attendue : portable et tablette 16 px, puis proportionnelle à la largeur d'écran.
const screens = [
  { name: "portable", width: 390, height: 844, rootPx: 16 },
  { name: "tablette", width: 820, height: 1180, rootPx: 16 },
  { name: "1080p", width: 1920, height: 1080, rootPx: 18 },
  { name: "2K", width: 2560, height: 1440, rootPx: 24 },
  { name: "4K", width: 3840, height: 2160, rootPx: 36 },
];

for (const screen of screens) {
  test(`${screen.name} : pas de défilement horizontal, texte à l'échelle`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: screen.width, height: screen.height });
    await page.goto("/fr/");

    const rootPx = await page.evaluate(() =>
      parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
    expect(rootPx).toBe(screen.rootPx);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    // Sur grand écran, le contenu reste large mais centré avec des marges (il ne s'étire pas bord à bord).
    if (screen.width >= 1920) {
      // Le fond de l'en-tête fixe prend toute la largeur : c'est son contenu qui doit garder des marges.
      const box = await page.locator("header > div").boundingBox();
      expect(box!.width / screen.width).toBeGreaterThan(0.6);
      expect(box!.width / screen.width).toBeLessThan(0.9);
      expect(
        Math.abs(box!.x - (screen.width - box!.x - box!.width)),
      ).toBeLessThan(2);
    }
  });
}
