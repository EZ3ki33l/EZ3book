import AxeBuilder from "@axe-core/playwright";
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
const LANGS = ["fr", "en"];

test("security.txt : champs requis, expiration dans moins d'un an", async ({
  request,
}) => {
  const res = await request.get("/.well-known/security.txt");
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toMatch(/^Contact: \S+/m);
  expect(body).toMatch(/^Canonical: https:\/\/\S+/m);
  expect(body).toMatch(/^Preferred-Languages: fr, en$/m);
  expect(body).toMatch(/^Encryption: https:\/\/ez3ki33l\.ovh\/pgp-key\.asc$/m);
  const expires = new Date(body.match(/^Expires: (\S+)$/m)?.[1] ?? "");
  expect(expires.getTime()).toBeGreaterThan(Date.now());
  expect(expires.getTime()).toBeLessThan(Date.now() + 365 * 86_400_000);
});

test("robots.txt pointe vers le sitemap, qui liste chaque page dans les deux langues", async ({
  request,
}) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/^Sitemap: https:\/\/\S+\/sitemap\.xml$/m);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const lang of LANGS)
    for (const path of PATHS)
      expect(sitemap).toContain(`/${lang}/${path}</loc>`);
});

for (const lang of LANGS) {
  test(`/${lang}/contact/ : formulaire classique vers /api/contact, sans JavaScript`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`/${lang}/contact/`);
    const form = page.locator("form");
    await expect(form).toHaveAttribute("action", "/api/contact");
    await expect(form).toHaveAttribute("method", "post");
    for (const name of ["name", "email", "message", "website", "lang"])
      await expect(form.locator(`[name="${name}"]`)).toHaveCount(1);
    await expect(form.locator('[name="lang"]')).toHaveValue(lang);
    // Sans JavaScript, startedAt est désactivé donc jamais envoyé.
    await expect(form.locator('[name="startedAt"]')).toBeDisabled();
    // Le champ piège est masqué des visiteurs et des lecteurs d'écran.
    await expect(form.locator('[name="website"]')).toBeHidden();
    // Aucune adresse email en clair dans la page.
    expect(await page.locator("main").innerText()).not.toMatch(/\S+@\S+\.\S+/);
    await context.close();
  });
}

test("/fr/contact/ : avec JavaScript, startedAt reçoit l'heure de rendu", async ({
  page,
}) => {
  await page.goto("/fr/contact/");
  const field = page.locator('[name="startedAt"]');
  await expect(field).toBeEnabled();
  expect(Number(await field.inputValue())).toBeGreaterThan(1_700_000_000_000);
});

test("/fr/confidentialite/ : Discord, journaux nginx, absence de cookies", async ({
  page,
}) => {
  await page.goto("/fr/confidentialite/");
  const text = await page.locator("main").innerText();
  expect(text).toContain("Discord");
  expect(text).toMatch(/nginx[\s\S]*\d+ jours/i);
  expect(text).toMatch(/aucun cookie/i);
});

test("/en/confidentialite/ : même contenu en anglais", async ({ page }) => {
  await page.goto("/en/confidentialite/");
  const text = await page.locator("main").innerText();
  expect(text).toContain("Discord");
  expect(text).toMatch(/nginx[\s\S]*\d+ days/i);
  expect(text).toMatch(/no cookies/i);
});

for (const lang of LANGS) {
  test(`/${lang}/contact/ : aucune violation axe serious ou critical`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/contact/`);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      ),
    ).toEqual([]);
  });
}

for (const lang of LANGS) {
  test(`/${lang}/securite/ : empreinte PGP et clé publique à télécharger`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${lang}/securite/`);
    const main = page.locator("main");
    await expect(main).toContainText("8830 7E0C 46C8 4771 133A");
    await expect(main).not.toContainText("TODO-CONTENU");
    await expect(main.locator('a[href="/pgp-key.asc"]')).toBeVisible();
    const key = await (await request.get("/pgp-key.asc")).text();
    expect(key).toContain("BEGIN PGP PUBLIC KEY BLOCK");
  });
}

for (const [lang, name, motto, tagline] of [
  [
    "fr",
    "Romain alias EZ3ki33l",
    "Comprendre comment ça marche, puis comment ça casse.",
    "Support, Linux et cybersécurité",
  ],
  [
    "en",
    "Romain, aka EZ3ki33l",
    "Understand how it works, then how it breaks.",
    "Support, Linux and cybersecurity",
  ],
]) {
  test(`/${lang}/ : accroche et présentation`, async ({ page }) => {
    await page.goto(`/${lang}/`);
    await expect(page.locator("main")).toContainText(tagline);
    await page.goto(`/${lang}/a-propos/`);
    const main = page.locator("main");
    for (const text of [name, tagline, motto, "PostgreSQL"])
      await expect(main).toContainText(text);
  });
}
