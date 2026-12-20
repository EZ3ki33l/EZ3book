import { expect, test } from "@playwright/test";

// Ces tests lisent les en-têtes posés par nginx : projet « nginx » uniquement (voir playwright.config.ts).
test("aucune violation CSP sur chaque route, et un script injecté est bloqué", async ({
  page,
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [
    ...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1]).pathname,
    ),
    "/inexistant/",
  ];
  const consoleErrors: string[] = [];
  page.on("console", (m) => {
    if (/content security policy|refused to/i.test(m.text()))
      consoleErrors.push(m.text());
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __violations: string[] };
    w.__violations = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      w.__violations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });

  for (const path of paths) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.headers()["content-security-policy"]).not.toMatch(
      /unsafe-inline|unsafe-eval/,
    );
    const violations = await page.evaluate(
      () => (window as unknown as { __violations: string[] }).__violations,
    );
    expect(violations, `violations sur ${path}`).toEqual([]);
  }
  expect(consoleErrors).toEqual([]);

  // Un script ajouté après coup n'a pas de hachage autorisé : il ne doit pas s'exécuter.
  await page.goto("/fr/");
  const ran = await page.evaluate(() => {
    const s = document.createElement("script");
    s.textContent = "window.__pwned = true";
    document.head.append(s);
    return (window as unknown as { __pwned?: boolean }).__pwned === true;
  });
  expect(ran).toBe(false);
});

test("l'hydratation fonctionne malgré la CSP (le champ startedAt reçoit l'heure)", async ({
  page,
}) => {
  await page.goto("/fr/contact/");
  const field = page.locator('[name="startedAt"]');
  await expect(field).toBeEnabled();
});
