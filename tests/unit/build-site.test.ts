/* eslint-disable security/detect-non-literal-fs-filename -- chemins construits depuis un dossier temporaire de test */
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  readlink,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import {
  buildSite,
  formatAddedMessage,
  formatRejectedMessage,
  withFailureAlert,
  type BuildDeps,
} from "../../scripts/build-site.ts";
import type { RawMessage } from "../../lib/discord/fetch-channel.ts";
import { SiteContentSchema, type Repo } from "../../lib/content/types.ts";

const OWNER = "42";
const TOKEN = "SECRET-DISCORD-TOKEN";

const message = (id: string, content: string): RawMessage => ({
  id,
  authorId: OWNER,
  isBot: false,
  webhookId: null,
  content,
  timestamp: "2026-12-01T10:00:00.000000+00:00",
  editedTimestamp: null,
  attachments: [],
});
const withBadge: RawMessage = {
  ...message(
    "7",
    "type: certification\nversion: 1\ntitre: T\norganisme: O\ndate: 2026-11\nlien: https://www.credly.com/badges/abc\nfr: Texte.",
  ),
  attachments: [
    {
      url: "https://cdn.discordapp.com/attachments/1/2/badge.png?hm=SIGNATURE",
      contentType: "image/png",
      size: 3,
    },
  ],
};
const project = (slug: string) =>
  `type: project\nversion: 1\nslug: ${slug}\ntitre: Titre\nsource: private\nfr: Un projet.`;
const repo = (name: string): Repo => ({
  name,
  fullName: `octo/${name}`,
  description: null,
  language: null,
  stars: 1,
  pushedAt: "2026-12-01T10:00:00Z",
  htmlUrl: `https://github.com/octo/${name}`,
  topics: [],
  homepage: null,
  license: null,
  forks: 0,
  openIssues: 0,
  createdAt: null,
  languages: [],
  commits: [],
});

let dir: string;
let clock: number;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "vitrine-build-"));
  clock = Date.parse("2026-12-20T10:00:00Z");
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const deps = (over: Partial<BuildDeps> = {}): BuildDeps => ({
  // Le jeton existe seulement dans cette fermeture, comme dans le vrai point d'entrée.
  fetchMessages: async () => (TOKEN ? [message("1", project("a"))] : []),
  fetchBadge: async () => new Uint8Array([1, 2, 3]),
  fetchRepos: async () => [repo("r1")],
  ownerId: OWNER,
  runNextBuild: async (_contentFile, outDir) => {
    await mkdir(join(outDir, "fr"), { recursive: true });
    await writeFile(join(outDir, "fr", "index.html"), "<html>");
  },
  releasesDir: dir,
  now: () => new Date((clock += 60_000)),
  ...over,
});

const current = async () => realpath(join(dir, "current"));
const entries = async () => (await readdir(dir)).sort();
const versions = async () => (await entries()).filter((e) => /^\d{4}-/.test(e));
const readJson = async (name: string) =>
  JSON.parse(await readFile(join(dir, name), "utf-8"));

describe("buildSite", () => {
  test("publie une version, pointe `current` dessus et écrit contenu et statut", async () => {
    const result = await buildSite(deps());
    expect(await current()).toBe(await realpath(join(dir, result.released)));
    expect(
      await readFile(join(dir, "current", "fr", "index.html"), "utf-8"),
    ).toBe("<html>");
    // Lien relatif : il reste valable si le dossier est monté ailleurs.
    expect(await readlink(join(dir, "current"))).toBe(result.released);
    const content = SiteContentSchema.parse(await readJson("content.json"));
    expect(content.items.map((i) => i.id)).toEqual(["1"]);
    expect(content.repos.map((r) => r.name)).toEqual(["r1"]);
    expect(await readJson("status.json")).toMatchObject({
      rejected: [],
      reposStale: false,
    });
  });

  test("écrit la map CSP de la version publiée à côté de `current`", async () => {
    const result = await buildSite(
      deps({
        runNextBuild: async (_c, outDir) => {
          await mkdir(join(outDir, "fr"), { recursive: true });
          await writeFile(
            join(outDir, "fr", "index.html"),
            "<script>a()</script>",
          );
        },
      }),
    );
    const map = await readFile(join(dir, "csp-map.conf"), "utf-8");
    expect(map).toMatch(/"\/fr\/" "'sha256-[^']+'";/);
    expect(result.released).toBeTruthy();
  });

  test("badge joint à une certification : publié sous /badges/<id>.png", async () => {
    const urls: string[] = [];
    await buildSite(
      deps({
        fetchMessages: async () => [withBadge, message("1", project("a"))],
        fetchBadge: async (url) => {
          urls.push(url);
          return new Uint8Array([1, 2, 3]);
        },
      }),
    );
    expect(urls).toEqual([withBadge.attachments[0].url]);
    expect(await readdir(join(dir, "current", "badges"))).toEqual(["7.png"]);
    expect([
      ...(await readFile(join(dir, "current", "badges", "7.png"))),
    ]).toEqual([1, 2, 3]);
    // L'adresse signée n'est écrite nulle part.
    expect(await readFile(join(dir, "content.json"), "utf-8")).not.toContain(
      "SIGNATURE",
    );
  });

  test("badge impossible à télécharger : le site en ligne ne change pas", async () => {
    const first = await buildSite(deps());
    const before = await entries();
    await expect(
      buildSite(
        deps({
          fetchMessages: async () => [withBadge],
          fetchBadge: async () => {
            throw new Error("503");
          },
        }),
      ),
    ).rejects.toThrow("503");
    expect(await current()).toBe(await realpath(join(dir, first.released)));
    expect(await entries()).toEqual(before);
  });

  test("fetchMessages lève : rien ne change, aucun dossier incomplet", async () => {
    const first = await buildSite(deps());
    const before = await entries();
    await expect(
      buildSite(
        deps({
          fetchMessages: async () => {
            throw new Error("401");
          },
        }),
      ),
    ).rejects.toThrow("401");
    expect(await current()).toBe(await realpath(join(dir, first.released)));
    expect(await entries()).toEqual(before);
  });

  test("runNextBuild lève : même garantie, aucune trace du build raté", async () => {
    const first = await buildSite(deps());
    const before = await entries();
    await expect(
      buildSite(
        deps({
          runNextBuild: async (_c, outDir) => {
            await mkdir(outDir, { recursive: true });
            await writeFile(join(outDir, "partiel.html"), "x");
            throw new Error("next a échoué");
          },
        }),
      ),
    ).rejects.toThrow("next a échoué");
    expect(await current()).toBe(await realpath(join(dir, first.released)));
    expect(await entries()).toEqual(before);
  });

  test("premier build qui échoue : pas de `current`, dossier vide", async () => {
    await expect(
      buildSite(
        deps({
          runNextBuild: async () => {
            throw new Error("boom");
          },
        }),
      ),
    ).rejects.toThrow("boom");
    expect(await entries()).toEqual([]);
  });

  test("fetchRepos lève : construction réussie, dépôts du précédent contenu, reposStale", async () => {
    await buildSite(deps());
    const result = await buildSite(
      deps({
        fetchRepos: async () => {
          throw new Error("403");
        },
      }),
    );
    expect(result.reposStale).toBe(true);
    const content = SiteContentSchema.parse(await readJson("content.json"));
    expect(content.repos.map((r) => r.name)).toEqual(["r1"]);
    expect(content.reposStale).toBe(true);
    expect(await readJson("status.json")).toMatchObject({ reposStale: true });
  });

  test("fetchRepos lève sans contenu précédent : repli sur fallback.json", async () => {
    const result = await buildSite(
      deps({
        fetchRepos: async () => {
          throw new Error("403");
        },
      }),
    );
    expect(result.reposStale).toBe(true);
    const fallback = SiteContentSchema.parse(
      JSON.parse(
        await readFile(join(process.cwd(), "content/fallback.json"), "utf-8"),
      ),
    );
    expect((await readJson("content.json")).repos).toEqual(fallback.repos);
  });

  test("salon vide : construction réussie avec items vides", async () => {
    await buildSite(deps({ fetchMessages: async () => [] }));
    expect((await readJson("content.json")).items).toEqual([]);
  });

  test("5 constructions : 3 versions conservées, `current` sur la plus récente", async () => {
    let last = "";
    for (let i = 0; i < 5; i++) last = (await buildSite(deps())).released;
    const kept = await versions();
    expect(kept).toHaveLength(3);
    expect(kept.at(-1)).toBe(last);
    expect(await current()).toBe(await realpath(join(dir, last)));
  });

  test("`keep` personnalisé", async () => {
    for (let i = 0; i < 4; i++) await buildSite(deps({ keep: 1 }));
    expect(await versions()).toHaveLength(1);
  });

  test("status.json liste les rejets", async () => {
    const result = await buildSite(
      deps({
        fetchMessages: async () => [
          message("1", project("a")),
          message("2", "pas le format"),
        ],
      }),
    );
    expect(result.rejected.map((r) => r.messageId)).toEqual(["2"]);
    const status = await readJson("status.json");
    expect(status.rejected[0].messageId).toBe("2");
    expect(status.rejected[0].reasons.length).toBeGreaterThan(0);
  });

  test("alerte : seulement les nouveaux contenus valides, une seule fois", async () => {
    const alerts: string[][] = [];
    const run = (...messages: RawMessage[]) =>
      buildSite(
        deps({
          fetchMessages: async () => messages,
          notifyAdded: async (items) => {
            alerts.push(items.map((i) => i.id));
          },
        }),
      );
    const first = message("1", project("a"));
    const second = message("2", project("b"));
    await run(first); // première version : rien à comparer
    expect(alerts).toEqual([]);
    await run(first, second, message("3", "pas le format"));
    expect(alerts).toEqual([["2"]]);
    await run(first, second);
    expect(alerts).toEqual([["2"]]);
  });

  test("alerte en échec : la version est publiée quand même", async () => {
    await buildSite(deps({ fetchMessages: async () => [] }));
    const result = await buildSite(
      deps({
        notifyAdded: async () => {
          throw new Error("500");
        },
      }),
    );
    expect(await current()).toBe(await realpath(join(dir, result.released)));
  });

  test("message d'alerte : titres listés, 2000 caractères au plus, aucune mention", () => {
    const item = {
      id: "1",
      version: 1 as const,
      type: "activity" as const,
      title: "@everyone Titre",
      text: { fr: "Texte" },
    };
    const payload = formatAddedMessage([item]);
    expect(payload.content).toContain("- @everyone Titre (activity)");
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(
      formatAddedMessage(Array(200).fill(item)).content.length,
    ).toBeLessThanOrEqual(2000);
  });

  test("rejet : une seule alerte par message refusé, une autre si la raison change", async () => {
    const alerts: string[][] = [];
    const run = (...messages: RawMessage[]) =>
      buildSite(
        deps({
          fetchMessages: async () => messages,
          notifyRejected: async (rejected) => {
            alerts.push(rejected.map((r) => `${r.messageId} ${r.excerpt}`));
          },
        }),
      );
    const bad = message("2", "pas le\nformat");
    await run(message("1", project("a")), bad);
    expect(alerts).toEqual([["2 pas le format"]]);
    await run(bad);
    expect(alerts).toHaveLength(1);
    await run(bad, message("3", "autre"));
    expect(alerts.at(-1)).toEqual(["3 autre"]);
    await run(message("2", "inconnue: x"));
    expect(alerts.at(-1)).toEqual(["2 inconnue: x"]);
  });

  test("alerte de rejet en échec : la version est publiée quand même", async () => {
    const result = await buildSite(
      deps({
        fetchMessages: async () => [message("2", "pas le format")],
        notifyRejected: async () => {
          throw new Error("500");
        },
      }),
    );
    expect(await current()).toBe(await realpath(join(dir, result.released)));
  });

  test("message de rejet : extrait et raisons, 2000 caractères au plus, aucune mention", () => {
    const one = {
      messageId: "2",
      reasons: ["unknown key: x"],
      excerpt: "x: 1",
    };
    const payload = formatRejectedMessage([one]);
    expect(payload.content).toContain("x: 1");
    expect(payload.content).toContain("unknown key: x");
    expect(payload.allowed_mentions).toEqual({ parse: [] });
    expect(
      formatRejectedMessage(Array(200).fill(one)).content.length,
    ).toBeLessThanOrEqual(2000);
  });

  test("le jeton Discord n'apparaît dans aucun fichier écrit", async () => {
    await buildSite(deps());
    const walk = async (p: string): Promise<string[]> =>
      (await readdir(p, { withFileTypes: true })).flatMap((e) =>
        e.isFile() ? [join(p, e.name)] : [],
      );
    const top = await walk(dir);
    const site = await walk(join(dir, "current", "fr"));
    for (const file of [...top, ...site])
      expect(await readFile(file, "utf-8")).not.toContain(TOKEN);
  });
});

describe("withFailureAlert", () => {
  let sent: string[];
  const notify = async (payload: { content: string }) => {
    sent.push(payload.content);
  };
  const failing = async () => {
    throw new Error("next build a échoué (code 1)");
  };
  beforeEach(() => {
    sent = [];
  });

  test("premier échec : une alerte avec la cause, et l'erreur se propage", async () => {
    await expect(withFailureAlert(dir, notify, failing)).rejects.toThrow(
      "code 1",
    );
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("next build a échoué (code 1)");
  });

  test("échecs suivants : silence jusqu'à la prochaine réussite", async () => {
    for (let i = 0; i < 3; i++)
      await expect(withFailureAlert(dir, notify, failing)).rejects.toThrow();
    expect(sent).toHaveLength(1);
    expect(await withFailureAlert(dir, notify, async () => "ok")).toBe("ok");
    await expect(withFailureAlert(dir, notify, failing)).rejects.toThrow();
    expect(sent).toHaveLength(2);
  });

  test("alerte non partie : nouvel essai à l'échec suivant, cause d'origine conservée", async () => {
    const down = async () => {
      throw new Error("webhook");
    };
    await expect(withFailureAlert(dir, down, failing)).rejects.toThrow(
      "code 1",
    );
    await expect(withFailureAlert(dir, notify, failing)).rejects.toThrow();
    expect(sent).toHaveLength(1);
  });

  test("sans webhook d'alerte : l'erreur se propage, rien n'est écrit", async () => {
    await expect(withFailureAlert(dir, undefined, failing)).rejects.toThrow(
      "code 1",
    );
    expect(await entries()).toEqual([]);
  });
});
