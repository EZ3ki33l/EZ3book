import { describe, expect, test, vi } from "vitest";
import {
  fetchPublicRepos,
  GithubError,
  withDetails,
} from "../../lib/github/fetch-repos.ts";
import { filterPublicRepos } from "../../lib/github/filter.ts";

const repo = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  full_name: `octo/${name}`,
  description: "Une description",
  language: "TypeScript",
  stargazers_count: 3,
  pushed_at: "2026-12-01T10:00:00Z",
  html_url: `https://github.com/octo/${name}`,
  private: false,
  fork: false,
  archived: false,
  disabled: false,
  topics: ["linux"],
  homepage: "https://octo.example",
  license: { key: "mit", name: "MIT License" },
  forks_count: 1,
  open_issues_count: 2,
  created_at: "2026-01-05T08:00:00Z",
  id: 1,
  champ_inconnu: { x: 1 },
  ...extra,
});

describe("filterPublicRepos", () => {
  test("écarte privé, fork, archivé et désactivé ; le canari n'apparaît nulle part", () => {
    const result = filterPublicRepos([
      repo("ok"),
      repo("PRIVATE-CANARY", { private: true }),
      repo("un-fork", { fork: true }),
      repo("vieux", { archived: true }),
      repo("casse", { disabled: true }),
    ]);
    expect(result.map((r) => r.name)).toEqual(["ok"]);
    expect(JSON.stringify(result)).not.toContain("PRIVATE-CANARY");
  });

  test("renvoie la forme Repo", () => {
    expect(filterPublicRepos([repo("ok")])).toEqual([
      {
        name: "ok",
        fullName: "octo/ok",
        description: "Une description",
        language: "TypeScript",
        stars: 3,
        pushedAt: "2026-12-01T10:00:00Z",
        htmlUrl: "https://github.com/octo/ok",
        topics: ["linux"],
        homepage: "https://octo.example",
        license: "MIT License",
        forks: 1,
        openIssues: 2,
        createdAt: "2026-01-05T08:00:00Z",
        languages: [],
        commits: [],
      },
    ]);
  });

  test("site vide, en http ou piégé : ignoré, le dépôt reste listé", () => {
    const result = filterPublicRepos([
      repo("vide", { homepage: "" }),
      repo("http", { homepage: "http://octo.example" }),
      repo("js", { homepage: "javascript:alert(1)" }),
      repo("nul", { homepage: null, license: null }),
    ]);
    expect(result.map((r) => [r.name, r.homepage])).toEqual([
      ["vide", null],
      ["http", null],
      ["js", null],
      ["nul", null],
    ]);
    expect(result[3].license).toBeNull();
  });

  test("description et langue null acceptées", () => {
    const [r] = filterPublicRepos([
      repo("ok", { description: null, language: null }),
    ]);
    expect(r.description).toBeNull();
    expect(r.language).toBeNull();
  });

  test("html_url d'un autre domaine rejeté, sans lever", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = filterPublicRepos([
      repo("mauvais", { html_url: "https://evil.example/octo/mauvais" }),
      repo("http", { html_url: "http://github.com/octo/http" }),
      repo("ok"),
    ]);
    expect(result.map((r) => r.name)).toEqual(["ok"]);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0].join(" ")).toContain("2");
    expect(warn.mock.calls[0].join(" ")).not.toContain("mauvais");
    warn.mockRestore();
  });

  test("entrée qui n'est pas un objet ou champ de type faux rejeté", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      filterPublicRepos([
        null,
        "x",
        3,
        repo("ok", { stargazers_count: "beaucoup" }),
      ]),
    ).toEqual([]);
    vi.restoreAllMocks();
  });
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

const scripted = (...responses: Response[]) => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next) throw new Error("réponse imprévue");
    return next;
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
};

const hundred = (prefix: string) =>
  Array.from({ length: 100 }, (_, i) => repo(`${prefix}${i}`));

describe("fetchPublicRepos", () => {
  test("3 pages de 100 au plus", async () => {
    const { fetchImpl, calls } = scripted(
      json(hundred("a")),
      json(hundred("b")),
      json(hundred("c")),
      json(hundred("d")),
    );
    const repos = await fetchPublicRepos({ login: "octo", fetchImpl });
    expect(repos).toHaveLength(300);
    expect(calls).toHaveLength(3);
    expect(calls[0].url).toContain("https://api.github.com/users/octo/repos");
    expect(calls[1].url).toContain("page=2");
  });

  test("s'arrête à la première page incomplète et filtre le privé", async () => {
    const { fetchImpl, calls } = scripted(
      json([repo("ok"), repo("PRIVATE-CANARY", { private: true })]),
    );
    const repos = await fetchPublicRepos({ login: "octo", fetchImpl });
    expect(repos.map((r) => r.name)).toEqual(["ok"]);
    expect(calls).toHaveLength(1);
  });

  test("jeton envoyé seulement s'il est fourni", async () => {
    const withToken = scripted(json([]));
    await fetchPublicRepos({
      login: "octo",
      token: "ghp_SECRET",
      fetchImpl: withToken.fetchImpl,
    });
    expect(
      new Headers(withToken.calls[0].init?.headers).get("authorization"),
    ).toBe("Bearer ghp_SECRET");

    const without = scripted(json([]));
    await fetchPublicRepos({ login: "octo", fetchImpl: without.fetchImpl });
    expect(
      new Headers(without.calls[0].init?.headers).has("authorization"),
    ).toBe(false);
  });

  for (const status of [403, 404, 500]) {
    test(`HTTP ${status} lève GithubError sans le jeton`, async () => {
      const error = await fetchPublicRepos({
        login: "octo",
        token: "ghp_SECRET",
        fetchImpl: scripted(json({ message: "ghp_SECRET" }, status)).fetchImpl,
      }).catch((e) => e);
      expect(error).toBeInstanceOf(GithubError);
      expect(error.message).toContain(String(status));
      expect(error.message).not.toContain("ghp_SECRET");
    });
  }

  test("réponse non tableau lève", async () => {
    await expect(
      fetchPublicRepos({
        login: "octo",
        fetchImpl: scripted(json({ message: "x" })).fetchImpl,
      }),
    ).rejects.toThrow(GithubError);
  });

  test("délai dépassé lève", async () => {
    const hang = ((_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason),
        );
      })) as unknown as typeof fetch;
    await expect(
      fetchPublicRepos({ login: "octo", fetchImpl: hang, timeoutMs: 20 }),
    ).rejects.toThrow(GithubError);
  });

  test("identifiant de compte invalide refusé avant tout appel", async () => {
    const { fetchImpl, calls } = scripted(json([]));
    await expect(
      fetchPublicRepos({ login: "../admin", fetchImpl }),
    ).rejects.toThrow(GithubError);
    expect(calls).toHaveLength(0);
  });
});

describe("withDetails", () => {
  const [base] = filterPublicRepos([repo("ok")]);
  const sha = "a".repeat(40);
  const commit = (message: string, extra: Record<string, unknown> = {}) => ({
    sha,
    html_url: `https://github.com/octo/ok/commit/${sha}`,
    commit: { message, committer: { date: "2026-12-20T09:00:00Z" } },
    ...extra,
  });
  // Réponse choisie selon l'adresse : les deux appels d'un dépôt partent en parallèle.
  const byUrl = (routes: Record<string, Response>) => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      const key = Object.keys(routes).find((k) => url.includes(k));
      if (!key) throw new Error(`réponse imprévue : ${url}`);
      // eslint-disable-next-line security/detect-object-injection -- clé tirée des routes du test
      return routes[key].clone();
    }) as unknown as typeof fetch;
    return { fetchImpl, calls };
  };

  test("langages triés, commits réduits à leur première ligne, jeton envoyé", async () => {
    const { fetchImpl, calls } = byUrl({
      "/languages": json({ CSS: 10, TypeScript: 90 }),
      "/commits?per_page=5": json([commit("feat: titre\n\ncorps long")]),
    });
    const [r] = await withDetails([base], { token: "ghp_SECRET", fetchImpl });
    expect(r.languages).toEqual([
      { name: "TypeScript", bytes: 90 },
      { name: "CSS", bytes: 10 },
    ]);
    expect(r.commits).toEqual([
      {
        sha,
        message: "feat: titre",
        date: "2026-12-20T09:00:00Z",
        url: `https://github.com/octo/ok/commit/${sha}`,
      },
    ]);
    expect(calls.map((c) => c.url).sort()).toEqual([
      "https://api.github.com/repos/octo/ok/commits?per_page=5",
      "https://api.github.com/repos/octo/ok/languages",
    ]);
    for (const c of calls)
      expect(new Headers(c.init?.headers).get("authorization")).toBe(
        "Bearer ghp_SECRET",
      );
  });

  test("dépôt vide (409) : aucun commit, sans compter d'échec", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { fetchImpl } = byUrl({
      "/languages": json({}),
      "/commits": json({ message: "Git Repository is empty." }, 409),
    });
    const [r] = await withDetails([base], { fetchImpl });
    expect(r.commits).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  test("échec HTTP ou réponse invalide : dépôt gardé sans ce détail, sans lever", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { fetchImpl } = byUrl({
      "/languages": json({ message: "x" }, 403),
      "/commits": json([{ sha: 3 }]),
    });
    const [r] = await withDetails([base], { fetchImpl });
    expect(r.languages).toEqual([]);
    expect(r.commits).toEqual([]);
    expect(warn.mock.calls[0].join(" ")).toContain("2");
    warn.mockRestore();
  });

  test("licence « Other » : identifiant SPDX lu dans le fichier, sinon « Other » gardé", async () => {
    const [other] = filterPublicRepos([
      repo("ok", { license: { key: "other", name: "Other" } }),
    ]);
    const licenseOf = async (text: string) => {
      const { fetchImpl } = byUrl({
        "/languages": json({}),
        "/commits": json([]),
        "/license": json({ content: Buffer.from(text).toString("base64") }),
      });
      return (await withDetails([other], { fetchImpl }))[0].license;
    };
    expect(
      await licenseOf(
        "Résumé\r\nSPDX-License-Identifier: PolyForm-Noncommercial-1.0.0\r\n\r\nfin",
      ),
    ).toBe("PolyForm-Noncommercial-1.0.0");
    expect(await licenseOf("Tous droits réservés.")).toBe("Other");
    expect(await licenseOf("SPDX-License-Identifier: <b>x</b>")).toBe("Other");
  });

  test("commit hors github.com ou sha non hexadécimal : détail écarté, dépôt gardé", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of [
      commit("x", { html_url: "https://evil.example/c" }),
      commit("x", { sha: "pas-un-sha" }),
    ]) {
      const { fetchImpl } = byUrl({
        "/languages": json({ TypeScript: 1 }),
        "/commits": json([bad]),
      });
      const [r] = await withDetails([base], { fetchImpl });
      expect(r.name).toBe("ok");
      expect(r.commits).toEqual([]);
    }
    vi.restoreAllMocks();
  });
});
