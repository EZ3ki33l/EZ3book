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
});

export const SiteContentSchema = z.strictObject({
  generatedAt: z.iso.datetime(),
  items: z.array(ContentItemSchema),
  repos: z.array(RepoSchema),
  reposStale: z.boolean(),
});

export type Repo = z.output<typeof RepoSchema>;
export type SiteContent = z.output<typeof SiteContentSchema>;
