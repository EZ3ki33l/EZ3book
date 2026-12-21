import type { ContentItem } from "../schemas/content.ts";
import type { RawMessage } from "./fetch-channel.ts";
import { parseMessage } from "./parse-message.ts";

export type Rejected = { messageId: string; reasons: string[] };

// Bots, webhooks et autres auteurs sont ignorés sans rejet : ce n'est pas du contenu du propriétaire.
// Un message modifié en contenu invalide arrive ici avec son nouveau texte : il est rejeté, donc retiré du site.
export function loadDiscordContent(
  messages: RawMessage[],
  ownerId: string,
): { items: ContentItem[]; rejected: Rejected[] } {
  const items: ContentItem[] = [];
  const rejected: Rejected[] = [];
  const slugs = new Set<string>();

  const mine = messages
    .filter((m) => !m.isBot && m.webhookId === null && m.authorId === ownerId)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  // Du plus récent au plus ancien : le premier message d'un slug gagne.
  for (const m of mine) {
    const result = parseMessage(m.content, m.id);
    if (!result.ok) {
      rejected.push({ messageId: m.id, reasons: result.reasons });
    } else if (result.item.type === "project" && slugs.has(result.item.slug)) {
      rejected.push({
        messageId: m.id,
        reasons: [`duplicate slug: ${result.item.slug}`],
      });
    } else {
      if (result.item.type === "project") slugs.add(result.item.slug);
      items.push(result.item);
    }
  }
  return { items, rejected };
}
