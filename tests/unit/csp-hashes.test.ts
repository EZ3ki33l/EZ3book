/* eslint-disable security/detect-non-literal-fs-filename -- chemins construits depuis un dossier temporaire de test */
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import {
  collectInlineScriptHashes,
  renderNginxCspMap,
} from "../../scripts/csp-hashes.ts";

const sha = (s: string) =>
  `sha256-${createHash("sha256").update(s).digest("base64")}`;

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "vitrine-csp-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const page = async (path: string, html: string) => {
  await mkdir(join(dir, path, ".."), { recursive: true });
  await writeFile(join(dir, path), html);
};

describe("collectInlineScriptHashes", () => {
  test("un HTML avec deux scripts en ligne donne deux hachages", async () => {
    await page(
      "fr/index.html",
      "<html><script>a()</script><p>x</p><script>b()</script></html>",
    );
    const map = await collectInlineScriptHashes(dir);
    expect(map.get("/fr/")).toEqual([sha("a()"), sha("b()")].sort());
  });

  test("un script avec src est ignoré, un doublon n'est compté qu'une fois", async () => {
    await page(
      "fr/index.html",
      '<script src="/_next/x.js" async></script><script>a()</script><script>a()</script>',
    );
    expect((await collectInlineScriptHashes(dir)).get("/fr/")).toEqual([
      sha("a()"),
    ]);
  });

  test("balises en majuscules ou fermées avec une espace : reconnues comme le navigateur le ferait", async () => {
    await page(
      "fr/index.html",
      '<SCRIPT SRC="/x.js"></SCRIPT><SCRIPT>a()</SCRIPT ><script>b()</script\n>',
    );
    expect((await collectInlineScriptHashes(dir)).get("/fr/")).toEqual(
      [sha("a()"), sha("b()")].sort(),
    );
  });

  test("la clé est le chemin servi : dossier pour index.html, fichier sinon", async () => {
    await page("index.html", "<script>r()</script>");
    await page("404.html", "<script>n()</script>");
    await page("en/projets/index.html", "<script>p()</script>");
    const keys = [...(await collectInlineScriptHashes(dir)).keys()].sort();
    expect(keys).toEqual(["/", "/404.html", "/en/projets/"]);
  });

  test("une page sans script en ligne donne une liste vide ; les fichiers non HTML sont ignorés", async () => {
    await page("fr/index.html", "<p>rien</p>");
    await page("robots.txt", "<script>x()</script>");
    const map = await collectInlineScriptHashes(dir);
    expect(map.get("/fr/")).toEqual([]);
    expect(map.has("/robots.txt")).toBe(false);
  });
});

describe("renderNginxCspMap", () => {
  const hashes = new Map([
    ["/fr/", ["sha256-b", "sha256-a"]],
    ["/404.html", ["sha256-c"]],
    ["/vide/", []],
  ]);

  test("sortie déterministe, quel que soit l'ordre d'insertion", () => {
    const reversed = new Map([...hashes].reverse());
    expect(renderNginxCspMap(hashes)).toBe(renderNginxCspMap(reversed));
  });

  test("une entrée de map par page avec ses hachages entre apostrophes", () => {
    const out = renderNginxCspMap(hashes);
    expect(out).toContain(`"/fr/" "'sha256-a' 'sha256-b'";`);
    expect(out).toContain(`"/404.html" "'sha256-c'";`);
    expect(out).toContain(`"/vide/" "";`);
    expect(out).toMatch(/^map \$csp_page \$csp_scripts \{/m);
  });
});
