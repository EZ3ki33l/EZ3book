import type { Repo } from "../content/types.ts";
import { filterPublicRepos } from "./filter.ts";

// Les messages d'erreur ne contiennent jamais le jeton ni le corps de la réponse.
export class GithubError extends Error {}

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

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    // GitHub refuse les requêtes sans User-Agent.
    "User-Agent": "vitrine-build",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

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
