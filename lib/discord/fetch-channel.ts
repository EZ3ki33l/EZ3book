import { z } from "zod";

export type RawMessage = {
  id: string;
  authorId: string;
  isBot: boolean;
  webhookId: string | null;
  content: string;
  timestamp: string;
  editedTimestamp: string | null;
  attachments: { url: string; contentType: string | null; size: number }[];
};

// Les messages d'erreur ne contiennent jamais le jeton ni le corps de la réponse.
export class DiscordError extends Error {}

const PAGE_SIZE = 100;
const API = "https://discord.com/api/v10";

// Réponse Discord : contenu non fiable, validé avant usage.
const ApiMessagesSchema = z.array(
  z.object({
    id: z.string().regex(/^\d{1,20}$/),
    author: z.object({ id: z.string(), bot: z.boolean().optional() }),
    webhook_id: z.string().nullish(),
    content: z.string(),
    timestamp: z.string(),
    edited_timestamp: z.string().nullish(),
    attachments: z
      .array(
        z.object({
          url: z.string(),
          content_type: z.string().nullish(),
          size: z.int().nonnegative(),
        }),
      )
      .default([]),
  }),
);

export async function fetchChannelMessages(opts: {
  token: string;
  channelId: string;
  fetchImpl?: typeof fetch;
  maxMessages?: number;
  timeoutMs?: number;
}): Promise<RawMessage[]> {
  const {
    token,
    channelId,
    fetchImpl = fetch,
    maxMessages = 200,
    timeoutMs = 8000,
  } = opts;
  // Évite qu'un identifiant mal formé change le chemin appelé.
  if (!/^\d{1,20}$/.test(channelId))
    throw new DiscordError("Invalid channel id");

  const messages: RawMessage[] = [];
  let before: string | undefined;
  while (messages.length < maxMessages) {
    const limit = Math.min(PAGE_SIZE, maxMessages - messages.length);
    const query = new URLSearchParams({ limit: String(limit) });
    if (before) query.set("before", before);

    let response: Response;
    try {
      response = await fetchImpl(
        `${API}/channels/${channelId}/messages?${query}`,
        {
          headers: { Authorization: `Bot ${token}` },
          signal: AbortSignal.timeout(timeoutMs),
        },
      );
    } catch {
      throw new DiscordError("Discord request failed or timed out");
    }
    if (!response.ok)
      throw new DiscordError(`Discord responded with HTTP ${response.status}`);

    const parsed = ApiMessagesSchema.safeParse(
      await response.json().catch(() => null),
    );
    if (!parsed.success)
      throw new DiscordError("Unexpected Discord response format");

    // Borné même si le serveur ignorait `limit`.
    const page = parsed.data.slice(0, limit);
    for (const m of page)
      messages.push({
        id: m.id,
        authorId: m.author.id,
        isBot: m.author.bot ?? false,
        webhookId: m.webhook_id ?? null,
        content: m.content,
        timestamp: m.timestamp,
        editedTimestamp: m.edited_timestamp ?? null,
        attachments: m.attachments.map((a) => ({
          url: a.url,
          contentType: a.content_type ?? null,
          size: a.size,
        })),
      });
    // Page incomplète : plus rien avant. Discord renvoie du plus récent au plus ancien.
    if (page.length < limit) break;
    before = page[page.length - 1].id;
  }
  return messages;
}
