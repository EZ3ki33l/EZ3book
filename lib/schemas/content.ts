import z from "zod";
import { boundedText } from "./text.ts";
import { httpsUrlSchema } from "./url.ts";
import { ALLOWED_VERIFICATION_HOSTS } from "../../content/config.ts";

export const FORMAT_VERSION = 1;

export const LocalizedTextSchema = z
  .strictObject({
    fr: boundedText(1, 400, { multiline: true }).optional(),
    en: boundedText(1, 400, { multiline: true }).optional(),
  })
  .refine((text) => text.fr !== undefined || text.en !== undefined, {
    error: "Au moins une langue (fr ou en) est requise",
  });

const common = {
  id: z.string().regex(/^\d{1,20}$/),
  version: z.literal(FORMAT_VERSION),
};

const title = boundedText(1, 100, { multiline: false });
const tags = z.array(boundedText(1, 30, { multiline: false })).max(5);
const anyHttpURL = httpsUrlSchema("any");
const monthYear = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const CertificationSchema = z.strictObject({
  ...common,
  type: z.literal("certification"),
  title,
  issuer: boundedText(1, 100, { multiline: false }),
  date: monthYear,
  link: httpsUrlSchema(ALLOWED_VERIFICATION_HOSTS),
  // Image publiée sous /badges/<id>.png : posé par loadDiscordContent, jamais par le texte du message.
  badge: z.boolean().optional(),
  text: LocalizedTextSchema,
  tags: tags.optional(),
});

export const ProjectSchema = z.strictObject({
  ...common,
  type: z.literal("project"),
  slug: z
    .string()
    .max(60)
    .regex(/^[a-z0-9-]+$/)
    .refine((slug) => !/^-|-$|--/.test(slug), { error: "Slug invalide" }),
  title,
  source: z
    .string()
    .regex(
      /^(private|github:[A-Za-z0-9-]{1,39}\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,100})$/,
    ),
  text: LocalizedTextSchema,
  link: anyHttpURL.optional(),
  site: anyHttpURL.optional(),
  tags: tags.optional(),
  featured: z.boolean().optional(),
});

export const ActivitySchema = z.strictObject({
  ...common,
  type: z.literal("activity"),
  title,
  text: LocalizedTextSchema,
  link: anyHttpURL.optional(),
  tags: tags.optional(),
});

export const ArticleMetaSchema = z.strictObject({
  ...common,
  type: z.literal("article"),
  title,
  summary: LocalizedTextSchema,
  date: monthYear,
  tags: tags.optional(),
  attachments: z
    .strictObject({
      fr: boundedText(1, 100, { multiline: false }).optional(),
      en: boundedText(1, 100, { multiline: false }).optional(),
    })
    .refine((files) => files.fr !== undefined || files.en !== undefined, {
      error: "Au moins une pièce jointe (fr ou en) est requise",
    }),
});

export const ContentItemSchema = z.discriminatedUnion("type", [
  CertificationSchema,
  ProjectSchema,
  ActivitySchema,
  ArticleMetaSchema,
]);

export type ContentItem = z.output<typeof ContentItemSchema>;
