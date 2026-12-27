import { z } from "zod";
import { httpsUrlSchema } from "./url.ts";

const nonEmpty = z.string().min(1);

const discordWebhook = httpsUrlSchema(["discord.com"]).refine(
  (value) => new URL(value).pathname.startsWith("/api/webhooks/"),
  { error: "Chemin de webhook attendu" },
);

const BuildEnvSchema = z.object({
  DISCORD_BOT_TOKEN: nonEmpty,
  DISCORD_CHANNEL_ID: nonEmpty,
  DISCORD_OWNER_ID: nonEmpty,
  DISCORD_ALERT_WEBHOOK_URL: discordWebhook.optional(),
  GITHUB_LOGIN: nonEmpty,
  GITHUB_TOKEN: nonEmpty.optional(),
  SITE_ORIGIN: httpsUrlSchema("any"),
});

const ContactEnvSchema = z.object({
  DISCORD_WEBHOOK_URL: discordWebhook,
  DISCORD_ALERT_WEBHOOK_URL: discordWebhook.optional(),
  ALLOWED_ORIGIN: httpsUrlSchema("any"),
  PORT: z.coerce.number().int().min(1).max(65535),
});

export type BuildEnv = z.output<typeof BuildEnvSchema>;
export type ContactEnv = z.output<typeof ContactEnvSchema>;

function parseEnv<T extends z.ZodType>(
  schema: T,
  env: Record<string, string | undefined>,
): z.output<T> {
  // Une variable vide vaut une variable absente.
  const present = Object.fromEntries(
    Object.entries(env).filter(
      ([, value]) => value !== undefined && value !== "",
    ),
  );
  const result = schema.safeParse(present);
  if (!result.success) {
    // Uniquement les noms : la valeur peut être un secret.
    const names = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(
      `Variables d'environnement invalides : ${names.join(", ")}`,
    );
  }
  return result.data;
}

export const parseBuildEnv = (
  env: Record<string, string | undefined>,
): BuildEnv => parseEnv(BuildEnvSchema, env);

export const parseContactEnv = (
  env: Record<string, string | undefined>,
): ContactEnv => parseEnv(ContactEnvSchema, env);
