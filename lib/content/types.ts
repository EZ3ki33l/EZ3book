import z from "zod";
import { httpsUrlSchema } from "../schemas/url.ts";
import { ContentItemSchema } from "../schemas/content.ts";

export const RepoSchema = z.strictObject({
  name: z.string().max(120),
  fullName: z.string().max(140),
  description: z.string().max(500).nullable(),
  language: z.string().max(50).nullable(),
  stars: z.int().nonnegative(),
  pushedAt: z.iso.datetime(),
  htmlUrl: httpsUrlSchema(["github.com"]),
  // Ajoutés après coup : valeurs par défaut pour qu'un ancien content.json reste lisible.
  topics: z.array(z.string().max(50)).max(20).default([]),
  homepage: httpsUrlSchema("any").nullable().default(null),
  license: z.string().max(100).nullable().default(null),
  forks: z.int().nonnegative().default(0),
  openIssues: z.int().nonnegative().default(0),
  createdAt: z.iso.datetime().nullable().default(null),
  // Octets de code par langage, du plus présent au moins présent.
  languages: z
    .array(
      z.strictObject({
        name: z.string().max(50),
        bytes: z.int().nonnegative(),
      }),
    )
    .max(30)
    .default([]),
  // Derniers commits, du plus récent au plus ancien : première ligne du message seulement.
  commits: z
    .array(
      z.strictObject({
        sha: z.string().regex(/^[0-9a-f]{40}$/),
        message: z.string().max(200),
        date: z.iso.datetime(),
        url: httpsUrlSchema(["github.com"]),
      }),
    )
    .max(5)
    .default([]),
});

export const SiteContentSchema = z.strictObject({
  generatedAt: z.iso.datetime(),
  items: z.array(ContentItemSchema),
  repos: z.array(RepoSchema),
  reposStale: z.boolean(),
});

export type Repo = z.output<typeof RepoSchema>;
export type SiteContent = z.output<typeof SiteContentSchema>;
