/* eslint-disable security/detect-non-literal-fs-filename -- chemins issus de la configuration du job, jamais d'un visiteur */
// Construit le site depuis Discord et GitHub, puis bascule `current` atomiquement.
// Une construction en échec ne touche jamais au site en ligne.
import { spawn } from "node:child_process";
import {
  cp,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import {
  fetchChannelMessages,
  type RawMessage,
} from "../lib/discord/fetch-channel.ts";
import {
  loadDiscordContent,
  type Rejected,
} from "../lib/discord/load-content.ts";
import { SiteContentSchema, type Repo } from "../lib/content/types.ts";
import { fetchPublicRepos, withDetails } from "../lib/github/fetch-repos.ts";
import { parseBuildEnv } from "../lib/schemas/env.ts";
import { writeNginxCspMap } from "./csp-hashes.ts";

export type BuildDeps = {
  fetchMessages(): Promise<RawMessage[]>;
  fetchRepos(): Promise<Repo[]>;
  ownerId: string;
  runNextBuild(contentFile: string, outDir: string): Promise<void>;
  releasesDir: string;
  // Dernier contenu publié, source des dépôts quand GitHub échoue. Défaut : <releasesDir>/content.json.
  previousContentFile?: string;
  now(): Date;
  keep?: number;
};
export type BuildResult = {
  released: string;
  rejected: Rejected[];
  reposStale: boolean;
};

const VERSION = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/;
const FALLBACK = new URL("../content/fallback.json", import.meta.url);

// Écriture atomique : fichier temporaire puis renommage.
async function writeAtomic(path: string, data: string) {
  const tmp = `${path}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, path);
}

// Dépôts du dernier contenu publié, sinon de fallback.json.
async function staleRepos(previous: string): Promise<Repo[]> {
  for (const file of [previous, FALLBACK]) {
    try {
      const parsed = SiteContentSchema.safeParse(
        JSON.parse(await readFile(file, "utf-8")),
      );
      if (parsed.success) return parsed.data.repos;
    } catch {
      // Absent ou illisible : on essaie la source suivante.
    }
  }
  return [];
}

export async function buildSite(deps: BuildDeps): Promise<BuildResult> {
  const { releasesDir, keep = 3 } = deps;

  // (1) Toute erreur Discord se propage : rien n'a encore été écrit.
  const messages = await deps.fetchMessages();
  const { items, rejected } = loadDiscordContent(messages, deps.ownerId);

  // (2) GitHub en échec : on garde les dépôts connus et on le signale.
  let repos: Repo[];
  let reposStale = false;
  try {
    repos = await deps.fetchRepos();
  } catch {
    repos = await staleRepos(
      deps.previousContentFile ?? join(releasesDir, "content.json"),
    );
    reposStale = true;
  }

  const now = deps.now();
  const name = now.toISOString().replace(/[:.]/g, "-");
  await mkdir(releasesDir, { recursive: true });
  // shortcut: suppose une seule construction à la fois (le job planifié ne se chevauche pas), à verrouiller sinon.
  for (const entry of await readdir(releasesDir))
    if (entry.startsWith(".tmp-"))
      await rm(join(releasesDir, entry), { recursive: true, force: true });

  const work = join(releasesDir, `.tmp-${name}`);
  const link = join(releasesDir, `.tmp-link-${name}`);
  try {
    // (3) Le contenu est validé avant d'être écrit : un contenu invalide fait échouer la construction.
    const content = SiteContentSchema.parse({
      generatedAt: now.toISOString(),
      items,
      repos,
      reposStale,
    });
    await mkdir(work);
    const contentFile = join(work, "content.json");
    await writeFile(contentFile, JSON.stringify(content, null, 2));

    // (4) Construction dans un dossier temporaire.
    await deps.runNextBuild(contentFile, join(work, "site"));
    await rename(join(work, "site"), join(releasesDir, name));

    // (5) Hachages CSP de cette version, lus par nginx au prochain rechargement (voir la note du spike CSP).
    await writeNginxCspMap(
      join(releasesDir, name),
      join(releasesDir, "csp-map.conf"),
    );

    // Bascule : lien relatif temporaire puis renommage, atomique sous Linux.
    await symlink(name, link);
    await rename(link, join(releasesDir, "current"));
    await writeAtomic(
      join(releasesDir, "content.json"),
      JSON.stringify(content, null, 2),
    );
  } catch (error) {
    await rm(link, { force: true });
    await rm(join(releasesDir, name), { recursive: true, force: true });
    throw error;
  } finally {
    await rm(work, { recursive: true, force: true });
  }

  // (6) Le site est déjà en ligne : un échec de nettoyage ne doit pas faire échouer la construction.
  try {
    const versions = (await readdir(releasesDir))
      .filter((e) => VERSION.test(e))
      .sort();
    for (const old of versions.slice(0, Math.max(0, versions.length - keep)))
      await rm(join(releasesDir, old), { recursive: true, force: true });
  } catch (error) {
    console.warn(
      "Nettoyage des anciennes versions impossible :",
      (error as Error).message,
    );
  }

  // (7) Statut lisible : date, rejets, dépôts périmés.
  await writeAtomic(
    join(releasesDir, "status.json"),
    JSON.stringify(
      { generatedAt: now.toISOString(), released: name, rejected, reposStale },
      null,
      2,
    ),
  );
  return { released: name, rejected, reposStale };
}

// `next build` avec le contenu voulu, puis déplacement de `out/` dans le dossier de version.
async function runNextBuild(contentFile: string, outDir: string) {
  await rm("out", { recursive: true, force: true });
  const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
  await new Promise<void>((done, fail) => {
    spawn(process.execPath, [next, "build"], {
      stdio: "inherit",
      env: { ...process.env, CONTENT_FILE: resolve(contentFile) },
    })
      .on("error", fail)
      .on("exit", (code) =>
        code === 0
          ? done()
          : fail(new Error(`next build a échoué (code ${code})`)),
      );
  });
  // Copie puis suppression : `rename` échoue si `out/` et releases sont sur deux volumes.
  await cp("out", outDir, { recursive: true });
  await rm("out", { recursive: true, force: true });
}

if (import.meta.main) {
  const env = parseBuildEnv(process.env);
  const result = await buildSite({
    fetchMessages: () =>
      fetchChannelMessages({
        token: env.DISCORD_BOT_TOKEN,
        channelId: env.DISCORD_CHANNEL_ID,
      }),
    fetchRepos: async () =>
      withDetails(
        await fetchPublicRepos({
          login: env.GITHUB_LOGIN,
          token: env.GITHUB_TOKEN,
        }),
        { token: env.GITHUB_TOKEN },
      ),
    ownerId: env.DISCORD_OWNER_ID,
    runNextBuild,
    releasesDir: resolve(process.env.RELEASES_DIR ?? "releases"),
    now: () => new Date(),
  });
  console.log(`Version publiée : ${result.released}`);
  console.log(
    `Rejets : ${result.rejected.length}${result.reposStale ? " (dépôts GitHub périmés)" : ""}`,
  );
}
