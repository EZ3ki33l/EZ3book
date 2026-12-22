import z from "zod";
import { RepoSchema, type Repo } from "../content/types.ts";
import { filterPublicRepos } from "./filter.ts";

// Les messages d'erreur ne contiennent jamais le jeton ni le corps de la réponse.
export class GithubError extends Error {}

function githubHeaders(token?: string) {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    // GitHub refuse les requêtes sans User-Agent.
    "User-Agent": "vitrine-build",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

const PAGE_SIZE = 100;
const MAX_PAGES = 3;

export async function fetchPublicRepos(opts: {
  login: string;
  token?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<Repo[]> {
  const { login, token, fetchImpl = fetch, timeoutMs = 8000 } = opts;
  // Évite qu'un identifiant mal formé change le chemin appelé.
  if (!/^[A-Za-z0-9-]{1,39}$/.test(login))
    throw new GithubError("Invalid login");

  const headers = githubHeaders(token);

  const raw: unknown[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const query = new URLSearchParams({
      per_page: String(PAGE_SIZE),
      page: String(page),
      type: "owner",
      sort: "pushed",
    });
    let response: Response;
    try {
      response = await fetchImpl(
        `https://api.github.com/users/${login}/repos?${query}`,
        {
          headers,
          signal: AbortSignal.timeout(timeoutMs),
        },
      );
    } catch {
      throw new GithubError("GitHub request failed or timed out");
    }
    if (!response.ok)
      throw new GithubError(`GitHub responded with HTTP ${response.status}`);

    const body: unknown = await response.json().catch(() => null);
    if (!Array.isArray(body))
      throw new GithubError("Unexpected GitHub response format");
    raw.push(...body);
    if (body.length < PAGE_SIZE) break;
  }
  return filterPublicRepos(raw);
}

// Réponses de GitHub : contenu non fiable, validé. Les champs inconnus sont tolérés.
const LanguagesSchema = z.record(z.string().max(50), z.int().nonnegative());
const CommitsSchema = z.array(
  z.object({
    sha: z.string(),
    html_url: z.string(),
    commit: z.object({
      message: z.string(),
      committer: z.object({ date: z.string() }),
    }),
  }),
);
const LicenseSchema = z.object({ content: z.string() });
const SPDX_LINE = /^SPDX-License-Identifier:[ \t]*([A-Za-z0-9.+-]{1,100})\s*$/m;
const MAX_LANGUAGES = 30;
const COMMITS = 5;

// Ajoute à chaque dépôt la répartition de ses langages et ses derniers commits (deux appels par
// dépôt, un de plus quand GitHub ne reconnaît pas la licence). Un appel en échec ne fait pas échouer la construction : le dépôt reste listé, sans ce détail.
// shortcut: appels tous en parallèle, à étaler si la liste dépasse quelques dizaines de dépôts.
export async function withDetails(
  repos: Repo[],
  opts: { token?: string; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<Repo[]> {
  const { token, fetchImpl = fetch, timeoutMs = 8000 } = opts;
  let failed = 0;
  const get = async <T>(
    url: string,
    parse: (body: unknown) => T,
    empty: T,
  ): Promise<T> => {
    try {
      const response = await fetchImpl(url, {
        headers: githubHeaders(token),
        signal: AbortSignal.timeout(timeoutMs),
      });
      // 409 : dépôt vide, sans commit. Ce n'est pas un échec.
      if (response.status === 409) return empty;
      if (!response.ok) throw new GithubError(`HTTP ${response.status}`);
      return parse(await response.json());
    } catch {
      failed++;
      return empty;
    }
  };

  const result = await Promise.all(
    repos.map(async (repo) => {
      const base = `https://api.github.com/repos/${repo.fullName
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
      const [languages, commits, license] = await Promise.all([
        get(
          `${base}/languages`,
          (body) =>
            Object.entries(LanguagesSchema.parse(body))
              .map(([name, bytes]) => ({ name, bytes }))
              .sort((a, b) => b.bytes - a.bytes)
              .slice(0, MAX_LANGUAGES),
          [],
        ),
        get(
          `${base}/commits?per_page=${COMMITS}`,
          (body) =>
            CommitsSchema.parse(body)
              .slice(0, COMMITS)
              .map((c) => ({
                sha: c.sha,
                // Première ligne seulement, coupée : le reste du message n'est pas affiché.
                message: c.commit.message.split("\n")[0].slice(0, 200),
                date: c.commit.committer.date,
                url: c.html_url,
              })),
          [],
        ),
        // « Other » : licence inconnue de GitHub (PolyForm, par exemple), son nom est dans le fichier.
        repo.license === "Other"
          ? get(
              `${base}/license`,
              (body) => {
                // GitHub coupe le base64 en lignes.
                const { content } = LicenseSchema.parse(body);
                const text = Buffer.from(content, "base64").toString("utf-8");
                return SPDX_LINE.exec(text)?.[1] ?? repo.license;
              },
              repo.license,
            )
          : repo.license,
      ]);
      // Second contrôle (sha, longueurs, domaine) : un détail invalide est écarté, pas le dépôt.
      const checked = RepoSchema.safeParse({
        ...repo,
        languages,
        commits,
        license,
      });
      if (checked.success) return checked.data;
      failed++;
      return repo;
    }),
  );
  // Le compte seulement, comme pour les dépôts invalides.
  if (failed > 0) console.warn(`github: ${failed} appel(s) de détail en échec`);
  return result;
}
