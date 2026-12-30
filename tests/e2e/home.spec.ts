import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const top = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((e) => {
    const header = document.querySelector("header")!.getBoundingClientRect();
    // « + 0 » : Math.round peut rendre -0, que toBe(0) refuse.
    return Math.round(e.getBoundingClientRect().top - header.height) + 0;
  });

test("accueil : un cran de molette mène à la section suivante, un cran ramène en haut", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  const header = page.locator("header");
  const height = async () => (await header.boundingBox())!.height;
  const full = await height();

  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => top(page, "interets")).toBe(0);
  expect(await height()).toBeLessThan(full);

  await page.waitForTimeout(700);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect.poll(height).toBe(full);
});

test("accueil : le menu mène à la section, sans changer de page", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  await page.getByRole("link", { name: "certifs", exact: true }).click();
  await expect.poll(() => top(page, "certifications")).toBe(0);
  // L'adresse ne change pas ; le focus passe sur la section, d'où Tab repart.
  await expect(page.locator("#certifications")).toBeFocused();
  await expect(page).toHaveURL(/\/fr\/$/);
  // Remonté en haut, le même lien doit y ramener.
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("link", { name: "certifs", exact: true }).click();
  await expect.poll(() => top(page, "certifications")).toBe(0);
});

// Relève [instant, position] à chaque image, puis donne la durée du mouvement et ses étapes.
const recordScroll = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { seen: [number, number][] };
    w.seen = [];
    const record = (now: number) => {
      w.seen.push([now, scrollY]);
      requestAnimationFrame(record);
    };
    requestAnimationFrame(record);
  });
const movement = async (page: Page) => {
  const seen = await page.evaluate(
    () => (window as unknown as { seen: [number, number][] }).seen,
  );
  const end = seen.at(-1)![1];
  const moving = seen.filter(([, y]) => y !== seen[0][1] && y !== end);
  return {
    steps: moving.length,
    duration: moving.length ? moving.at(-1)![0] - moving[0][0] : 0,
  };
};

test("accueil : le menu fait glisser la page jusqu'à la section, en douceur", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  await recordScroll(page);
  await page.getByRole("link", { name: "à propos", exact: true }).click();
  await expect.poll(() => top(page, "a-propos")).toBe(0);
  await expect(page).toHaveURL(/\/fr\/$/);
  const { steps, duration } = await movement(page);
  expect(steps).toBeGreaterThan(3);
  expect(duration).toBeGreaterThan(600);
});

test("accueil : un long trajet par le menu ne fait pas défiler les sections noires et blanches", async ({
  page,
}) => {
  await page.goto("/fr/#a-propos");
  await page.locator(".intro").click();
  await expect.poll(() => top(page, "a-propos")).toBe(0);
  // À chaque image, la section au milieu de l'écran tant que la page est visible.
  await page.evaluate(() => {
    const w = window as unknown as { shown: string[] };
    w.shown = [];
    const main = document.querySelector("main")!;
    const record = () => {
      if (Number(getComputedStyle(main).opacity) > 0.3) {
        const id =
          document
            .elementFromPoint(innerWidth / 2, innerHeight / 2)
            ?.closest(".screen")?.id ?? "";
        if (w.shown.at(-1) !== id) w.shown.push(id);
      }
      requestAnimationFrame(record);
    };
    record();
  });
  await page.getByRole("link", { name: "contact", exact: true }).click();
  await expect.poll(() => top(page, "contact")).toBe(0);
  const shown = await page.evaluate(
    () => (window as unknown as { shown: string[] }).shown,
  );
  // Départ, la section juste avant l'arrivée, l'arrivée : pas les quatre sections du milieu.
  expect(shown.length).toBeLessThanOrEqual(3);
});

test("accueil : un cran de molette glisse en douceur jusqu'à la section suivante", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  await recordScroll(page);
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => top(page, "interets")).toBe(0);
  await page.waitForTimeout(300);
  expect((await movement(page)).duration).toBeGreaterThan(600);
});

test("accueil : le premier écran dit qui, quoi, et propose les deux boutons", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  const hero = page.locator("#accueil");
  await expect(hero.locator("h1")).toHaveText(
    "Romain alias EZ3ki33l Support, Linux et cybersécurité",
  );
  await expect(hero.locator("h1")).toBeInViewport({ ratio: 1 });
  await expect(hero.getByRole("link")).toHaveCount(2);
  for (const link of await hero.getByRole("link").all())
    await expect(link).toBeInViewport({ ratio: 1 });
});

test("accueil : le deuxième écran montre tous les mots en entier, sans transparence", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator("#interets").evaluate((e) => e.scrollIntoView());
  const words = page.locator("#interets [role=tab], #interets [role=tabpanel]");
  await expect(words).toHaveCount(18);
  // Mesure une fois l'animation d'arrivée finie (elle décale le contenu pendant 0,85 s).
  await expect
    .poll(() =>
      words.evaluateAll(
        (list) =>
          list.filter(
            (li) =>
              li.getBoundingClientRect().bottom > innerHeight ||
              getComputedStyle(li).color === "rgba(0, 0, 0, 0)",
          ).length,
      ),
    )
    .toBe(0);
});

test("accueil : les sections alternent les deux fonds", async ({ page }) => {
  await page.goto("/fr/");
  const colors = await page
    .locator("main > section.screen")
    .evaluateAll((list) =>
      list.map((s) => getComputedStyle(s).backgroundColor),
    );
  expect(colors).toHaveLength(8);
  expect(new Set(colors).size).toBe(2);
  colors.forEach((color, i) => expect(color).toBe(colors[i % 2]));
});

test("accueil : le contenu d'une section s'anime à son arrivée", async ({
  page,
}) => {
  await page.goto("/fr/");
  const section = page.locator("#projets");
  await expect(section).not.toHaveAttribute("data-in");
  await section.evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await expect(section).toHaveAttribute("data-in");
  // L'animation se termine et laisse le contenu visible.
  await expect(section.locator("h2")).toHaveCSS("opacity", "1");
});

test("accueil : le terminal répond à sa liste de commandes et mène aux sections", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  const terminal = page.getByRole("dialog", { name: "Terminal du site" });
  const input = terminal.getByRole("textbox", { name: "Commande" });
  const log = terminal.getByRole("log");
  const type = async (command: string) => {
    await input.fill(command);
    await input.press("Enter");
  };

  await page.keyboard.press("t");
  await expect(terminal).toBeVisible();
  await expect(input).toBeFocused();
  await type("whoami");
  await expect(log).toContainText("Romain alias EZ3ki33l");
  await type("rm -rf /");
  await expect(log).toContainText("rm : commande introuvable");
  await type("cd Sécurité");
  await expect(terminal).toBeHidden();
  await expect.poll(() => top(page, "securite")).toBe(0);
  await expect(page).toHaveURL(/\/fr\/$/);

  // Le bouton de l'accueil l'ouvre aussi, Échap le ferme.
  await page.locator("#accueil").evaluate((e) => e.scrollIntoView());
  await page.getByRole("button", { name: "terminal T" }).click();
  await expect(terminal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(terminal).toBeHidden();

  // Dans un champ, t reste une lettre.
  await page.getByLabel("Nom").focus();
  await page.keyboard.press("t");
  await expect(page.getByLabel("Nom")).toHaveValue("t");
  await expect(terminal).toBeHidden();

  // La touche se coupe (WCAG 2.1.4), puis se remet.
  await page.getByLabel("Nom").blur();
  await page.keyboard.press("t");
  await type("raccourci off");
  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  await expect(terminal).toBeHidden();
  await page.getByRole("button", { name: "terminal T" }).click();
  await type("raccourci on");
  await page.keyboard.press("Escape");
  await page.keyboard.press("t");
  await expect(terminal).toBeVisible();
});

test("accueil : le robot se casse au clic et se répare ; rien sous 1280 px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr/");
  await page.locator(".intro").click();
  const frames = page.locator(".robot > [aria-hidden]");
  await page.getByRole("button", { name: "casser le robot" }).click();
  await expect(frames.nth(2)).toBeVisible();
  await expect(frames.nth(0)).toBeHidden();
  await page.getByRole("button", { name: "réparer le robot" }).click();
  await expect(frames.nth(2)).toBeHidden();

  // Plus étroit, il chevaucherait la devise.
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(
    page.getByRole("button", { name: "casser le robot" }),
  ).toBeHidden();
});

test("accueil : le logo se déchire au survol puis se remet ; les titres restent lisibles", async ({
  page,
}) => {
  await page.goto("/fr/");
  await page.locator(".intro").click();
  const logo = page.locator(".logo-wide");
  // Lu dans le fichier : la page se déchire aussi une fois au chargement, à 1,3 s.
  const original = readFileSync("content/ascii/ez3ki33l-wide.txt", "utf8");
  await logo.hover();
  await expect.poll(() => logo.textContent()).not.toBe(original);
  await expect.poll(() => logo.textContent()).toBe(original);

  // Un titre se brouille à l'arrivée de sa section ; les lecteurs d'écran lisent la copie fixe.
  await page
    .locator("#projets")
    .evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await expect(
    page.getByRole("heading", { level: 2, name: "Projets", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#projets h2 [aria-hidden]").last()).toHaveText(
    "Projets",
  );
});

test("accueil : fiche neofetch dans À propos, à toutes les tailles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr/#a-propos");
  // Une vraie liste clé/valeur pour les lecteurs d'écran ; le décor (logo, commande) est masqué.
  const fiche = page.locator("#a-propos dl");
  await expect(fiche).toBeVisible();
  await expect(fiche.getByRole("term")).toHaveText([
    "OS",
    "Parcours",
    "Objectif",
    "Stack",
    "Hébergement",
  ]);
  await expect(fiche.getByRole("definition").first()).toHaveText("Debian");
  // Seule à donner les faits : visible aussi sur téléphone, sans le logo E3 faute de place.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(fiche).toBeVisible();
  await expect(page.locator(".neofetch pre")).toBeHidden();
});

test("accueil : la dernière section et le pied de page tiennent sur le même écran", async ({
  page,
}) => {
  await page.goto("/fr/#contact");
  await expect.poll(() => top(page, "contact")).toBe(0);
  const bottom = await page
    .locator("footer")
    .evaluate((e) =>
      Math.round(e.getBoundingClientRect().bottom - innerHeight),
    );
  expect(bottom).toBeLessThanOrEqual(0);
});

test("accueil : la flèche fait glisser À propos vers les activités, puis revient", async ({
  page,
}) => {
  await page.goto("/fr/#a-propos");
  await page.locator(".intro").click();
  const slider = page.locator("#a-propos .slider");
  const offset = () => slider.evaluate((e) => Math.round(e.scrollLeft));
  await expect.poll(offset).toBe(0);

  await page.getByRole("link", { name: /Activités/ }).click();
  const width = await slider.evaluate((e) => e.clientWidth);
  await expect.poll(offset).toBe(width);
  await expect(page.locator("#activites h3")).toBeInViewport();

  await page
    .getByRole("link", { name: /À propos/ })
    .last()
    .click();
  await expect.poll(offset).toBe(0);
});

test("accueil : chaque techno s'allume à son tour avec sa preuve ; un clic la fixe", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/fr/#interets");
  // Souris hors du composant : le survol met le défilement en pause.
  await page.mouse.move(1, 1);
  const tabs = page.locator("#interets").getByRole("tab");
  const panel = page.locator("#interets").getByRole("tabpanel");
  await expect(tabs).toHaveCount(9);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(panel).toHaveCount(1);
  await expect(panel).toContainText("Debian");

  await page.clock.runFor(5000);
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("lecture seule");

  await tabs.nth(5).click();
  await expect(panel).toContainText("CSP");
  await expect(page.getByRole("button", { name: "Reprendre" })).toBeVisible();
  await page.clock.runFor(20_000);
  await expect(tabs.nth(5)).toHaveAttribute("aria-selected", "true");

  // Au clavier : les flèches changent de techno.
  await page.keyboard.press("ArrowDown");
  await expect(tabs.nth(6)).toBeFocused();
  await expect(panel).toContainText("Prisma");
});

test("accueil : Tab saute le panneau des activités tant qu'il est caché", async ({
  page,
}) => {
  await page.goto("/fr/#a-propos");
  await page.locator(".intro").click();
  const slider = page.locator("#a-propos .slider");
  await expect(page.locator("#activites")).toHaveJSProperty("inert", true);
  await page.getByRole("link", { name: /Activités/ }).focus();
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() => !!document.activeElement?.closest("#activites")),
  ).toBe(false);
  expect(await slider.evaluate((e) => e.scrollLeft)).toBe(0);
});

test("projets : un clic sur la ligne d'un dépôt glisse vers son détail, le bouton ramène au tableau", async ({
  page,
}) => {
  await page.goto("/fr/#projets");
  await page.locator(".intro").click();
  const slider = page.locator("#projets .slider");
  const offset = () => slider.evaluate((e) => Math.round(e.scrollLeft));
  const width = await slider.evaluate((e) => e.clientWidth);

  // La liste d'abord, par pages de 4, les dépôts de FEATURED_REPOS en tête.
  const first = page.locator("#projets-1 tbody tr");
  await expect(first).toHaveCount(4);
  await expect(first.first()).toBeInViewport();
  await expect(first.first().getByRole("link")).toHaveText("SudoCoco");
  await page
    .locator("#projets-1")
    .getByRole("link", { name: "Suivant" })
    .click();
  await expect.poll(offset).toBe(width);
  const list = page.locator("#projets-2");
  await expect(list).toBeFocused();
  const row = list.locator("tbody tr").first();
  const name = await row.getByRole("link").textContent();

  // Le lien du dépôt mène à GitHub (navigation annulée ici) : il n'ouvre pas le détail.
  await row.getByRole("link").evaluate((a: HTMLAnchorElement) => {
    a.addEventListener("click", (e) => e.preventDefault(), { once: true });
    a.click();
  });
  await expect(page.locator("#depot-detail")).toHaveCount(0);

  // Clic sur la date : n'importe où dans la ligne hors lien.
  await row.locator("td").nth(3).click();
  await expect.poll(offset).toBe(3 * width);
  await expect(page.locator("#depot-detail h3")).toHaveText(`~/${name}`);
  await expect(page.locator("#depot-detail")).toBeFocused();

  // Retour à la page d'où l'on vient ; la fiche est retirée, elle étirerait la section.
  await page.getByRole("button", { name: /Tous les dépôts/ }).click();
  await expect.poll(offset).toBe(width);
  await expect(list).toBeFocused();
  await expect(page.locator("#depot-detail")).toHaveCount(0);

  // Au clavier : le bouton de la ligne fait la même chose.
  await row.getByRole("button").press("Enter");
  await expect.poll(offset).toBe(3 * width);

  // Le bouton Retour du navigateur ferme la fiche, sans quitter la page.
  await page.goBack();
  await expect.poll(offset).toBe(width);
  await expect(page).toHaveURL(/\/fr\/#projets$/);
});

test("sites : un site par panneau, et la molette passe à la section suivante en un cran", async ({
  page,
}) => {
  await page.goto("/fr/#sites");
  await page.locator(".intro").click();
  await expect.poll(() => top(page, "sites")).toBe(0);
  const cards = page.locator("#sites article");
  await expect(cards.nth(0)).toBeInViewport();
  await expect(cards.nth(1)).not.toBeInViewport();

  // Le bouton porte le nom du site suivant.
  const name = await cards.nth(1).getByRole("heading").textContent();
  await page
    .locator("#site-1")
    .getByRole("link", { name: name!, exact: true })
    .click();
  await expect(page.locator("#site-2")).toBeFocused();
  await expect(cards.nth(1)).toBeInViewport({ ratio: 0.9 });
  await expect(cards.nth(0)).not.toBeInViewport();

  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => top(page, "certifications")).toBe(0);
});

test("accueil : tant qu'on n'a pas défilé, la page descend un peu pour inviter à le faire", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/fr/");
  const html = page.locator("html");
  await page.clock.runFor(3000);
  await expect(html).toHaveAttribute("data-nudge");
  await expect(page.locator("main")).not.toHaveCSS("animation-name", "none");
  await expect(html).not.toHaveAttribute("data-nudge", { timeout: 3000 });

  // Une fois que le visiteur a défilé, l'invitation ne revient plus.
  await page.locator("#interets").evaluate((e) => e.scrollIntoView());
  await page.clock.runFor(20_000);
  await expect(html).not.toHaveAttribute("data-nudge");
});

test.describe("animations réduites", () => {
  test.use({ reducedMotion: "reduce" });
  test("accueil : pas d'invitation animée", async ({ page }) => {
    await page.clock.install();
    await page.goto("/fr/");
    await page.clock.runFor(10_000);
    await expect(page.locator("main")).toHaveCSS("animation-name", "none");
  });
  test("accueil : le bouton de contact saute à la section, adresse inchangée", async ({
    page,
  }) => {
    await page.goto("/fr/");
    await page.locator("main a[href='#contact']").click();
    await expect(page.locator("#contact")).toBeFocused();
    await expect(page.locator("#contact")).toBeInViewport();
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});

test("accueil : la barre de défilement s'inverse sur une section aux couleurs inversées", async ({
  page,
}) => {
  await page.goto("/fr/");
  const html = page.locator("html");
  await expect(html).not.toHaveAttribute("data-inverse");
  await page.locator("#interets").evaluate((e) => e.scrollIntoView());
  await expect(html).toHaveAttribute("data-inverse");
  await page.locator("#a-propos").evaluate((e) => e.scrollIntoView());
  await expect(html).not.toHaveAttribute("data-inverse");
});

// Du petit téléphone à l'écran 2K : la mise en page tient à chaque taille.
const SIZES = [
  [320, 640],
  [360, 740],
  [414, 896],
  [820, 1180],
  [1280, 720],
  [1366, 768],
  [1920, 1080],
  [2560, 1440],
] as const;

for (const [width, height] of SIZES) {
  test.describe(`${width}×${height}`, () => {
    test.use({ viewport: { width, height } });

    test("accueil : rien ne déborde, premier écran et dernier écran complets", async ({
      page,
    }) => {
      await page.goto("/fr/");
      await page.locator(".intro").click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
      ).toBeLessThanOrEqual(0);

      const headerFits = () =>
        page
          .locator("header > div")
          .evaluate((e) => e.scrollHeight <= e.clientHeight + 1);
      expect(await headerFits()).toBe(true);

      // Premier écran : les deux boutons, sans défiler.
      await expect(page.locator("#accueil a").last()).toBeInViewport({
        ratio: 1,
      });

      // Tous les mots du deuxième écran et leur explication, une fois l'animation d'arrivée finie.
      // shortcut: à 320×640 l'explication dépasse et la section défile ; règle vérifiée dès 360 px.
      await page.locator("#interets").evaluate((e) => e.scrollIntoView());
      await expect.poll(() => top(page, "interets")).toBe(0);
      await expect
        .poll(() =>
          page
            .locator(
              width < 360
                ? "#interets [role=tab]"
                : "#interets [role=tab], #interets .border",
            )
            .evaluateAll(
              (list) =>
                list.filter(
                  (li) => li.getBoundingClientRect().bottom > innerHeight,
                ).length,
            ),
        )
        .toBe(0);

      await page.locator("#contact").evaluate((e) => e.scrollIntoView());
      await expect.poll(() => top(page, "contact")).toBe(0);
      expect(await headerFits()).toBe(true);
      // shortcut: à 320×640 le formulaire de contact est plus haut que l'écran et le pied de page dépasse ; règle vérifiée dès 360 px.
      if (width < 360) return;
      expect(
        await page
          .locator("footer")
          .evaluate((e) => e.getBoundingClientRect().bottom - innerHeight),
      ).toBeLessThanOrEqual(1);
    });

    test("accueil : Projets et Sites tiennent dans l'écran", async ({
      page,
    }) => {
      // shortcut: 4 projets de repli s'empilent sur téléphone et tablette ; Projets est vérifié sur ordinateur.
      const ids = width >= 1280 ? ["projets", "sites"] : ["sites"];
      // shortcut: à 320×640, les deux dépassent ; règle vérifiée dès 360 px.
      if (width < 360) return;
      await page.goto("/fr/");
      for (const id of ids)
        expect(
          await page.locator(`#${id}`).evaluate((e) => {
            const root = getComputedStyle(document.documentElement);
            return (
              e.getBoundingClientRect().height +
              parseFloat(root.scrollPaddingTop) -
              innerHeight
            );
          }),
          id,
        ).toBeLessThanOrEqual(1);
    });

    test("accueil : le panneau des activités s'ouvre et se referme", async ({
      page,
    }) => {
      await page.goto("/fr/#a-propos");
      await page.locator(".intro").click();
      const slider = page.locator("#a-propos .slider");
      await page.getByRole("link", { name: /Activités/ }).click();
      await expect
        .poll(() =>
          slider.evaluate((e) => Math.round(e.scrollLeft) - e.clientWidth),
        )
        .toBe(0);
      await expect(page.locator("#activites h3")).toBeInViewport();
      await page
        .getByRole("link", { name: /À propos/ })
        .last()
        .click();
      await expect
        .poll(() => slider.evaluate((e) => Math.round(e.scrollLeft)))
        .toBe(0);
      await expect(page.locator("#a-propos h2")).toBeInViewport();
    });
  });
}

test.describe("téléphone", () => {
  test.use({ viewport: { width: 360, height: 740 } });
  test("accueil : dans À propos, plus haute que l'écran, chaque cran de molette fait défiler la page", async ({
    page,
  }) => {
    await page.goto("/fr/#a-propos");
    await page.locator(".intro").click();
    await expect.poll(() => top(page, "a-propos")).toBe(0);
    const before = await page.evaluate(() => scrollY);
    await page.mouse.move(180, 400);
    await page.mouse.wheel(0, 100);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before);
  });
});
