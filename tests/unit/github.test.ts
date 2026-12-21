import { describe, expect, test, vi } from "vitest";
import { fetchPublicRepos, GithubError } from "../../lib/github/fetch-repos.ts";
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
      },
    ]);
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
