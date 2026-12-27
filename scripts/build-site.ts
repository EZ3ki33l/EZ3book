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
import { fetchBadge } from "../lib/discord/fetch-badge.ts";
import {
  loadDiscordContent,
  type Rejected,
} from "../lib/discord/load-content.ts";
import {
  SiteContentSchema,
  type Repo,
  type SiteContent,
} from "../lib/content/types.ts";
import { fetchPublicRepos, withDetails } from "../lib/github/fetch-repos.ts";
import type { ContentItem } from "../lib/schemas/content.ts";
import { parseBuildEnv } from "../lib/schemas/env.ts";
import { createWebhookPoster } from "../services/contact/server.ts";
import { writeNginxCspMap } from "./csp-hashes.ts";

export type RejectedExcerpt = Rejected & { excerpt: string };
export type BuildDeps = {
  fetchMessages(): Promise<RawMessage[]>;
  fetchBadge(url: string): Promise<Uint8Array>;
  fetchRepos(): Promise<Repo[]>;
  ownerId: string;
  runNextBuild(contentFile: string, outDir: string): Promise<void>;
  // Reçoit les contenus absents de la version précédente, une fois le site publié.
  notifyAdded?(items: ContentItem[]): Promise<void>;
  // Reçoit les messages refusés que la construction précédente n'avait pas déjà signalés.
  notifyRejected?(rejected: RejectedExcerpt[]): Promise<void>;
  releasesDir: string;
  // Dernier contenu publié : dépôts quand GitHub échoue, et repérage des nouveaux contenus. Défaut : <releasesDir>/content.json.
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

// `undefined` si le fichier est absent, illisible ou invalide.
async function readContent(
  file: string | URL,
): Promise<SiteContent | undefined> {
  try {
    return SiteContentSchema.safeParse(
      JSON.parse(await readFile(file, "utf-8")),
    ).data;
  } catch {
    return undefined;
  }
}

export function formatAddedMessage(items: ContentItem[]) {
  const lines = items.map((item) => `- ${item.title} (${item.type})`);
  return {
    // 2000 caractères au plus par message Discord.
    content:
      `✅ Contenu valide, pris en charge sur le site :\n${lines.join("\n")}`.slice(
        0,
        2000,
      ),
    allowed_mentions: { parse: [] },
  };
}

export function formatRejectedMessage(rejected: RejectedExcerpt[]) {
  const lines = rejected.map(
    (r) => `- « ${r.excerpt} » : ${r.reasons.join(" ; ")}`,
  );
  return {
    content: `❌ Message refusé, absent du site :\n${lines.join("\n")}`.slice(
      0,
      2000,
    ),
    allowed_mentions: { parse: [] },
  };
}

// Rejets déjà signalés, lus dans le statut de la construction précédente (vide s'il est absent ou illisible).
async function readKnownRejects(file: string): Promise<Set<string>> {
  try {
    const { rejected } = JSON.parse(await readFile(file, "utf-8")) as {
      rejected: Rejected[];
    };
    return new Set(rejected.map((r) => JSON.stringify(r)));
  } catch {
    return new Set();
  }
}

// Une seule alerte par panne : le job repasse toutes les 15 minutes, le fichier `failed` dit qu'elle est partie.
// shortcut: ne voit que les échecs du script, pas un conteneur qui ne démarre pas ou un arrêt par systemd ; ajouter OnFailure= si cela arrive.
export async function withFailureAlert<T>(
  releasesDir: string,
  notify: ((payload: { content: string }) => Promise<void>) | undefined,
  build: () => Promise<T>,
): Promise<T> {
  const marker = join(releasesDir, "failed");
  try {
    const result = await build();
    await rm(marker, { force: true });
    return result;
  } catch (error) {
    // `wx` : échoue si le fichier existe déjà. Toute autre erreur (disque plein) mérite l'alerte.
    const first =
      notify &&
      (await writeFile(marker, "", { flag: "wx" }).then(
        () => true,
        (e: NodeJS.ErrnoException) => e.code !== "EEXIST",
      ));
    if (first) {
      const payload = {
        content:
          `⚠️ Construction du site en échec : ${(error as Error).message}`.slice(
            0,
            1800,
          ) +
          "\nLe site en ligne reste sur la version précédente. Prochaine alerte seulement après une réussite.",
        allowed_mentions: { parse: [] },
      };
      try {
        await notify(payload);
      } catch {
        await rm(marker, { force: true });
        console.warn("Alerte Discord non envoyée");
      }
    }
    throw error;
  }
}

export async function buildSite(deps: BuildDeps): Promise<BuildResult> {
  const { releasesDir, keep = 3 } = deps;

  // (1) Toute erreur Discord se propage : rien n'a encore été écrit.
  const messages = await deps.fetchMessages();
  const { items, rejected } = loadDiscordContent(messages, deps.ownerId);
  const badges = await Promise.all(
    items
      .filter((item) => item.type === "certification" && item.badge)
      .map(async ({ id }) => ({
        id,
        image: await deps.fetchBadge(
          messages.find((m) => m.id === id)!.attachments[0].url,
        ),
      })),
  );

  const previous = await readContent(
    deps.previousContentFile ?? join(releasesDir, "content.json"),
  );

  // (2) GitHub en échec : on garde les dépôts connus et on le signale.
  let repos: Repo[];
  let reposStale = false;
  try {
    repos = await deps.fetchRepos();
  } catch {
    repos = (previous ?? (await readContent(FALLBACK)))?.repos ?? [];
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
    await mkdir(join(work, "site", "badges"), { recursive: true });
    for (const { id, image } of badges)
      await writeFile(join(work, "site", "badges", `${id}.png`), image);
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

  const knownRejects = await readKnownRejects(join(releasesDir, "status.json"));

  // (7) Statut lisible : date, rejets, dépôts périmés.
  await writeAtomic(
    join(releasesDir, "status.json"),
    JSON.stringify(
      { generatedAt: now.toISOString(), released: name, rejected, reposStale },
      null,
      2,
    ),
  );

  // (8) Alerte après publication : une construction en échec ne la répète pas toutes les 15 minutes.
  // Sans version précédente, tout paraîtrait nouveau : pas d'alerte.
  const known = new Set(previous?.items.map((item) => item.id));
  const added = previous ? items.filter((item) => !known.has(item.id)) : [];
  if (deps.notifyAdded && added.length > 0) {
    try {
      await deps.notifyAdded(added);
    } catch {
      // Sans le détail de l'erreur : l'URL du webhook est un secret.
      console.warn("Alerte Discord non envoyée");
    }
  }
  const refused = rejected
    .filter((r) => !knownRejects.has(JSON.stringify(r)))
    .map((r) => ({
      ...r,
      excerpt: messages
        .find((m) => m.id === r.messageId)!
        .content.replace(/\s+/g, " ")
        .slice(0, 80),
    }));
  if (deps.notifyRejected && refused.length > 0) {
    try {
      await deps.notifyRejected(refused);
    } catch {
      console.warn("Alerte Discord non envoyée");
    }
  }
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
  const postAlert =
    env.DISCORD_ALERT_WEBHOOK_URL &&
    createWebhookPoster(env.DISCORD_ALERT_WEBHOOK_URL);
  const notify = postAlert
    ? async (payload: unknown) => {
        const { status } = await postAlert(payload);
        if (status >= 300) throw new Error(`HTTP ${status}`);
      }
    : undefined;
  const releasesDir = resolve(process.env.RELEASES_DIR ?? "releases");
  const result = await withFailureAlert(releasesDir, notify, () =>
    buildSite({
      fetchMessages: () =>
        fetchChannelMessages({
          token: env.DISCORD_BOT_TOKEN,
          channelId: env.DISCORD_CHANNEL_ID,
        }),
      fetchBadge,
      fetchRepos: async () =>
        withDetails(
          await fetchPublicRepos({
            login: env.GITHUB_LOGIN,
            token: env.GITHUB_TOKEN,
          }),
          { token: env.GITHUB_TOKEN },
        ),
      ownerId: env.DISCORD_OWNER_ID,
      notifyAdded: notify && ((items) => notify(formatAddedMessage(items))),
      notifyRejected:
        notify && ((rejected) => notify(formatRejectedMessage(rejected))),
      runNextBuild,
      releasesDir,
      now: () => new Date(),
    }),
  );
  console.log(`Version publiée : ${result.released}`);
  console.log(
    `Rejets : ${result.rejected.length}${result.reposStale ? " (dépôts GitHub périmés)" : ""}`,
  );
}
