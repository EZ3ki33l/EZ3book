/* eslint-disable security/detect-non-literal-fs-filename -- chemins issus de la configuration du job, jamais d'un visiteur */
// Calcule les hachages CSP des scripts en ligne de chaque page exportée.
// Next 16 ajoute `integrity` aux scripts externes mais laisse ses scripts en ligne
// (`self.__next_f.push`) : sans hachage, `script-src 'self'` les bloquerait (voir la note du spike CSP).
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

// shortcut: analyse par expression régulière, suffisante pour le HTML généré par Next, à remplacer par un vrai analyseur si une balise contient `>` dans un attribut.
const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi;

// Chemin de route (clé de la map nginx) → hachages `sha256-…` triés et sans doublon.
export async function collectInlineScriptHashes(
  outDir: string,
): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>();
  const entries = await readdir(outDir, {
    recursive: true,
    withFileTypes: true,
  });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
    const file = join(entry.parentPath, entry.name);
    const route = "/" + relative(outDir, file).split(sep).join("/");
    const key = route.endsWith("/index.html")
      ? route.slice(0, -"index.html".length)
      : route === "/index.html"
        ? "/"
        : route;
    const hashes = new Set<string>();
    for (const [, attrs, body] of (await readFile(file, "utf-8")).matchAll(
      SCRIPT,
    )) {
      if (/\bsrc\s*=/i.test(attrs)) continue;
      hashes.add(
        `sha256-${createHash("sha256").update(body).digest("base64")}`,
      );
    }
    result.set(key, [...hashes].sort());
  }
  return result;
}

// Fragment nginx (contexte http) : `$csp_scripts` vaut les sources de script propres à `$csp_page`.
export function renderNginxCspMap(hashes: Map<string, string[]>): string {
  const lines = [...hashes.keys()].sort().map((key) => {
    const sources = [...(hashes.get(key) ?? [])]
      .sort()
      .map((h) => `'${h}'`)
      .join(" ");
    return `  "${key}" "${sources}";`;
  });
  return [
    "# Généré par scripts/csp-hashes.ts : ne pas modifier.",
    "map $csp_page $csp_scripts {",
    '  default "";',
    ...lines,
    "}",
    "",
  ].join("\n");
}

// Écrit le fragment pour un dossier exporté, de façon atomique (nginx peut le relire à tout moment).
export async function writeNginxCspMap(outDir: string, target: string) {
  await mkdir(dirname(target), { recursive: true });
  const tmp = `${target}.tmp`;
  await writeFile(
    tmp,
    renderNginxCspMap(await collectInlineScriptHashes(outDir)),
  );
  await rename(tmp, target);
}

if (import.meta.main) {
  const [outDir = "out", target = ".generated/csp-map.conf"] =
    process.argv.slice(2);
  await writeNginxCspMap(outDir, target);
  console.log(`CSP : ${target}`);
}
