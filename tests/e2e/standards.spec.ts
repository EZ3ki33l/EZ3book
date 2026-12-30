import { expect, test } from "@playwright/test";

// Les rubriques sont des sections de l'accueil : deux pages par langue.
const PATHS = ["", "confidentialite/"];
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
  test(`/${lang}/ : formulaire classique vers /api/contact, sans JavaScript`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`/${lang}/`);
    // Celui de la section Contact (le terminal de l'accueil a le sien).
    const form = page.locator("#contact form");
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

test("/fr/ : avec JavaScript, startedAt reçoit l'heure de rendu", async ({
  page,
}) => {
  await page.goto("/fr/");
  const field = page.locator('[name="startedAt"]');
  await expect(field).toBeEnabled();
  expect(Number(await field.inputValue())).toBeGreaterThan(1_700_000_000_000);
});

test("/fr/confidentialite/ : éditeur, hébergeur, données, droits", async ({
  page,
}) => {
  await page.goto("/fr/confidentialite/");
  const text = await page.locator("main").innerText();
  expect(text).toContain("Discord");
  expect(text).toMatch(/nginx[\s\S]*\d+ jours/i);
  expect(text).toMatch(/aucun cookie/i);
  for (const fact of ["Romain Rousset", "OVH SAS", "6 mois", "Gmail", "CNIL"])
    expect(text).toContain(fact);
  await expect(
    page.locator('main a[href="mailto:contact@ez3ki33l.ovh"]').first(),
  ).toBeVisible();
});

test("/en/confidentialite/ : même contenu en anglais", async ({ page }) => {
  await page.goto("/en/confidentialite/");
  const text = await page.locator("main").innerText();
  expect(text).toContain("Discord");
  expect(text).toMatch(/nginx[\s\S]*\d+ days/i);
  expect(text).toMatch(/no cookies/i);
  for (const fact of ["Romain Rousset", "OVH SAS", "6 months", "Gmail", "CNIL"])
    expect(text).toContain(fact);
});

for (const lang of LANGS) {
  test(`/${lang}/ : le pied de page mène aux mentions légales`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    await expect(
      page.locator(`footer a[href="/${lang}/confidentialite/"]`),
    ).toBeVisible();
  });

  test(`/${lang}/#securite : résultats datés des audits, un lien vers chaque outil`, async ({
    page,
  }) => {
    await page.goto(`/${lang}/`);
    const audits = page.locator("#securite p", {
      hasText: "Mozilla Observatory",
    });
    await expect(audits).toHaveText(
      lang === "fr"
        ? "Vérifié le 27 décembre 2026 : A+ sur Mozilla Observatory, SSL Labs et securityheaders.com."
        : "Checked on 27 December 2026: A+ on Mozilla Observatory, SSL Labs and securityheaders.com.",
    );
    const hrefs = await audits
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs.map((href) => new URL(href).hostname)).toEqual([
      "developer.mozilla.org",
      "www.ssllabs.com",
      "securityheaders.com",
    ]);
  });

  test(`/${lang}/#securite : empreinte PGP et clé publique à télécharger`, async ({
    page,
    request,
  }) => {
    await page.goto(`/${lang}/`);
    const main = page.locator("#securite");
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
    const main = page.locator("main");
    for (const text of [name, tagline, motto, "PostgreSQL"])
      await expect(main).toContainText(text);
  });
}
