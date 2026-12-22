import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const CONF = readFileSync("infra/nginx/security-headers.conf", "utf-8");
// Noms des en-têtes réellement posés par la configuration.
const CONF_HEADERS = [...CONF.matchAll(/^add_header (\S+)/gm)].map((m) =>
  m[1].toLowerCase(),
);

// Anciennes pages des rubriques, devenues des sections de l'accueil (redirects.conf).
const OLD_PAGES = [
  "projets",
  "sites",
  "certifications",
  "a-propos",
  "securite",
  "contact",
];

async function routes(request: import("@playwright/test").APIRequestContext) {
  const xml = await (await request.get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  return [...paths, "/inexistant/"];
}

test("la configuration couvre les huit en-têtes exigés", () => {
  expect(CONF_HEADERS.sort()).toEqual(
    [
      "content-security-policy",
      "cross-origin-opener-policy",
      "cross-origin-resource-policy",
      "permissions-policy",
      "referrer-policy",
      "strict-transport-security",
      "x-content-type-options",
      "x-frame-options",
    ].sort(),
  );
  // `always` partout, sinon les 404 et les redirections perdent leurs en-têtes.
  expect(CONF.match(/^add_header .* always;$/gm)).toHaveLength(8);
});

test("TLS 1.2 minimum, pas de numéro de version", () => {
  const outer = readFileSync(
    "infra/nginx/outer/ez3ki33l.ovh.https.conf",
    "utf-8",
  );
  expect(outer).toMatch(/ssl_protocols\s+TLSv1\.2 TLSv1\.3;/);
  // Le port 80 se déploie avant le certificat : aucune référence TLS dans ce fichier.
  expect(
    readFileSync("infra/nginx/outer/ez3ki33l.ovh.http.conf", "utf-8"),
  ).not.toMatch(/ssl_/);
  // Les en-têtes de sécurité ne sont posés qu'une fois, par le conteneur.
  expect(outer).not.toMatch(/add_header/);
  const conf = readFileSync("infra/nginx/vitrine.conf", "utf-8");
  expect(conf).toMatch(/server_tokens off;/);
  expect(conf).toMatch(/client_max_body_size 8k;/);
  expect(conf).toMatch(/limit_req zone=contact/);
  expect(conf).toMatch(/proxy_set_header X-Real-IP \$remote_addr;/);
});

test("HSTS : durée fixée, sans includeSubDomains ni preload", () => {
  expect(CONF).toMatch(/Strict-Transport-Security "max-age=63072000"/);
});

test("www est redirigé en 301 vers le domaine nu, en-têtes présents", async ({
  request,
}) => {
  const res = await request.get("/fr/projets/?a=1", {
    maxRedirects: 0,
    headers: { Host: "www.ez3ki33l.ovh" },
  });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toBe(
    "https://ez3ki33l.ovh/fr/projets/?a=1",
  );
  for (const name of CONF_HEADERS) expect(res.headers()[name]).toBeTruthy();
});

test("port 80 : redirection vers HTTPS", async ({ request }) => {
  const http = "http://127.0.0.1:4177";
  const res = await request.get(`${http}/fr/projets/?a=1`, { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toBe(
    "https://ez3ki33l.ovh/fr/projets/?a=1",
  );
});

test("nginx -t passe", async () => {
  const [cwd, map] = [
    process.cwd(),
    `${process.cwd()}/.generated/nginx-test/csp-map.conf`,
  ];
  const { stderr } = await promisify(execFile)("docker", [
    "run",
    "--rm",
    "-v",
    `${cwd}/infra/nginx:/etc/nginx/vitrine:ro`,
    "-v",
    `${cwd}/infra/nginx/vitrine.conf:/etc/nginx/conf.d/default.conf:ro`,
    "-v",
    `${map}:/srv/vitrine/csp-map.conf:ro`,
    "nginx:stable-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce",
    "nginx",
    "-t",
  ]);
  expect(stderr).toContain("test is successful");
});

test("le fichier HTTP de l'hôte passe nginx -t sans aucun certificat", async () => {
  const { stderr } = await promisify(execFile)("docker", [
    "run",
    "--rm",
    // Dossier des journaux, créé à la première étape de infra/deploy.md.
    "--tmpfs",
    "/var/log/vitrine",
    "-v",
    `${process.cwd()}/infra/nginx/outer/ez3ki33l.ovh.http.conf:/etc/nginx/conf.d/default.conf:ro`,
    "nginx:1.22-alpine@sha256:8745c93f1a1c33a8ec8c82707b9bb1c8fe9ebf2b5d82e9480e78625d809855a1",
    "nginx",
    "-t",
  ]);
  expect(stderr).toContain("test is successful");
});

test("chaque route, 404 et redirection de / comprises, porte tous les en-têtes", async ({
  request,
}) => {
  const paths = [
    ...(await routes(request)),
    "/",
    ...OLD_PAGES.map((page) => `/fr/${page}/`),
  ];
  expect(paths.length).toBeGreaterThan(10);
  for (const path of paths) {
    const res = await request.get(path, { maxRedirects: 0 });
    const h = res.headers();
    for (const name of CONF_HEADERS)
      expect(h[name], `${name} sur ${path}`).toBeTruthy();
    expect(h["server"], `Server sur ${path}`).toBe("nginx");
    expect(h["x-powered-by"], `X-Powered-By sur ${path}`).toBeUndefined();
    expect(h["content-security-policy"]).not.toMatch(
      /unsafe-inline|unsafe-eval/,
    );
  }
});

test("une page inexistante renvoie 404 avec la page ASCII", async ({
  request,
}) => {
  const res = await request.get("/inexistant/");
  expect(res.status()).toBe(404);
  expect(res.headers()["content-type"]).toContain("text/html");
});

test("aucune source map n'est servie", async ({ request }) => {
  const res = await request.get("/_next/static/chunks/app.js.map");
  expect(res.status()).toBe(404);
});

test("POST sur une page statique : 405", async ({ request }) => {
  for (const path of ["/fr/", "/fr/confidentialite/"])
    expect((await request.post(path)).status()).toBe(405);
});

test("un répertoire sans slash final est redirigé avec une Location relative", async ({
  request,
}) => {
  const res = await request.get("/fr/confidentialite", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toBe("/fr/confidentialite/");
});

test("les anciennes pages des rubriques mènent à leur section de l'accueil (301)", async ({
  request,
}) => {
  for (const lang of ["fr", "en"])
    for (const page of OLD_PAGES)
      for (const path of [`/${lang}/${page}/`, `/${lang}/${page}`]) {
        const res = await request.get(path, { maxRedirects: 0 });
        expect(res.status(), path).toBe(301);
        expect(res.headers()["location"], path).toBe(`/${lang}/#${page}`);
      }
});

// Review Focus 5 : redirection de `/` selon Accept-Language.
const cases: [string | undefined, string][] = [
  [undefined, "/fr/"],
  ["*", "/fr/"],
  ["de-DE", "/fr/"],
  ["fr-CA", "/fr/"],
  ["de-DE,en;q=0.9", "/fr/"],
  ["en-GB,en;q=0.8", "/en/"],
  ["EN", "/en/"],
  ["en", "/en/"],
];
for (const [accept, target] of cases) {
  test(`/ avec Accept-Language ${JSON.stringify(accept)} → ${target}`, async ({
    request,
  }) => {
    const res = await request.get("/", {
      maxRedirects: 0,
      headers: { "Accept-Language": accept ?? "" },
    });
    expect(res.status()).toBe(302);
    expect(res.headers()["location"]).toBe(target);
    expect(res.headers()["vary"]).toContain("Accept-Language");
  });
}

test("/securite ne cite que des en-têtes présents dans security-headers.conf", async ({
  page,
}) => {
  for (const lang of ["fr", "en"]) {
    await page.goto(`/${lang}/`);
    const text = await page.locator("#securite").innerText();
    const cited = text.match(/\b[A-Z][a-z]*(?:-[A-Z][a-z]+)+\b/g) ?? [];
    for (const name of cited)
      expect(CONF_HEADERS, `${name} cité sur /${lang}/securite/`).toContain(
        name.toLowerCase(),
      );
  }
});

// Chemin /api/contact : nginx vers le service (un faux service qui renvoie l'adresse reçue).
test("/api/contact : le service reçoit l'adresse réelle du visiteur, jamais celle qu'il prétend avoir", async ({
  request,
}) => {
  const res = await request.post("/api/contact", {
    headers: { "X-Real-IP": "6.6.6.6", "Content-Type": "application/json" },
    data: "{}",
  });
  expect(res.status()).toBe(200);
  const { ip } = (await res.json()) as { ip: string };
  // Chaîne complète : visiteur, proxy de l'hôte (écrase X-Real-IP), conteneur du site (real_ip), service.
  // Ni l'IP usurpée, ni celle du proxy ou de la passerelle Docker.
  expect(ip).toBe("127.0.0.1");
  // Le service a posé un X-Powered-By : nginx le retire.
  expect(res.headers()["x-powered-by"]).toBeUndefined();
  expect(res.headers()["content-security-policy"]).toBeTruthy();
});

test("/api/contact : corps de plus de 8 Ko refusé par nginx (413)", async ({
  request,
}) => {
  const res = await request.post("/api/contact", {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    data: "message=" + "a".repeat(9000),
  });
  expect(res.status()).toBe(413);
});

// Dernier de la série : il épuise la zone limit_req partagée par les tests ci-dessus.
test("/api/contact : une rafale est limitée (429)", async ({ request }) => {
  const statuses: number[] = [];
  for (let i = 0; i < 10; i++)
    statuses.push(
      (await request.post("/api/contact", { data: "{}" })).status(),
    );
  expect(statuses).toContain(429);
});

test("journaux : l'hôte écrit les deux ports dans /var/log/vitrine, le conteneur n'enregistre aucune requête", async ({
  request,
}) => {
  const mark = `trace-${Date.now()}`;
  await request.get(`/fr/?https-${mark}`);
  await request.get(`http://127.0.0.1:4177/?http-${mark}`, { maxRedirects: 0 });
  const host = () =>
    readFileSync(".generated/nginx-test/log/ez3ki33l.ovh.access.log", "utf-8");
  await expect.poll(host).toContain(`https-${mark}`);
  expect(host()).toContain(`http-${mark}`);
  const { stdout, stderr } = await promisify(execFile)("docker", [
    "logs",
    "vitrine-nginx-test",
  ]);
  expect(stdout + stderr).not.toContain(mark);
});
