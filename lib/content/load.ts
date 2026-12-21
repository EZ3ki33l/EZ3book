import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SiteContentSchema, type SiteContent } from "./types.ts";

function read(path: string): string | undefined {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- chemin venu de l'environnement du build, pas d'un visiteur
    return readFileSync(path, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

// Fichier absent : repli sur fallback.json. Fichier présent mais invalide : la construction échoue.
export function loadSiteContent(): SiteContent {
  const path =
    process.env.CONTENT_FILE ?? join(process.cwd(), ".generated/content.json");
  const raw = read(path) ?? read(join(process.cwd(), "content/fallback.json"));
  if (raw === undefined) throw new Error("content/fallback.json introuvable");
  return SiteContentSchema.parse(JSON.parse(raw));
}
