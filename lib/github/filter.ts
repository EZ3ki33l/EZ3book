import z from "zod";
import { httpsUrlSchema } from "../schemas/url.ts";
import { RepoSchema, type Repo } from "../content/types.ts";

// Réponse de l'API GitHub : contenu non fiable. Les champs inconnus sont tolérés, ceux utilisés sont validés.
export const GithubRepoSchema = z.object({
  name: z.string(),
  full_name: z.string(),
  description: z.string().nullable(),
  language: z.string().nullable(),
  stargazers_count: z.int().nonnegative(),
  pushed_at: z.string(),
  html_url: z.string().startsWith("https://github.com/"),
  private: z.boolean(),
  fork: z.boolean(),
  archived: z.boolean(),
  disabled: z.boolean(),
  topics: z.array(z.string()),
  homepage: z.string().nullable(),
  license: z.object({ name: z.string() }).nullable(),
  forks_count: z.int().nonnegative(),
  open_issues_count: z.int().nonnegative(),
  created_at: z.string(),
});

const HomepageSchema = httpsUrlSchema("any");

// shortcut: un dépôt vide (pushed_at null) échoue au schéma et n'est pas listé, à revoir s'il doit apparaître.
export function filterPublicRepos(raw: unknown[]): Repo[] {
  const repos: Repo[] = [];
  let invalid = 0;
  for (const entry of raw) {
    const parsed = GithubRepoSchema.safeParse(entry);
    if (!parsed.success) {
      invalid++;
      continue;
    }
    const r = parsed.data;
    if (r.private || r.fork || r.archived || r.disabled) continue;
    // Second contrôle : longueurs, date et domaine du schéma interne.
    const repo = RepoSchema.safeParse({
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      pushedAt: r.pushed_at,
      htmlUrl: r.html_url,
      topics: r.topics,
      // Champ libre sur GitHub (souvent vide) : une adresse non https est ignorée, le dépôt reste listé.
      homepage: HomepageSchema.safeParse(r.homepage).success
        ? r.homepage
        : null,
      license: r.license?.name ?? null,
      forks: r.forks_count,
      openIssues: r.open_issues_count,
      createdAt: r.created_at,
    });
    if (repo.success) repos.push(repo.data);
    else invalid++;
  }
  // Le compte seulement : une entrée invalide n'est jamais rendue ni journalisée.
  if (invalid > 0) console.warn(`github: ${invalid} entrée(s) ignorée(s)`);
  return repos;
}
