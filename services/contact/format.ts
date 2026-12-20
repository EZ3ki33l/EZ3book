import type { z } from "zod";
import type { ContactInputSchema } from "../../lib/schemas/contact.ts";

export type ContactInput = z.output<typeof ContactInputSchema>;

const LIMIT = 2000; // Discord compte en unités UTF-16 au plus ; on reste en dessous dans ce cas.
const ZWSP = "\u200B";

// Casse les mentions (@everyone, @here, <@id>, <@&id>, <#id>) sans toucher aux adresses email.
// Le bloc de code et `allowed_mentions` les désactivent déjà ; ceci est la troisième barrière.
const neutralize = (text: string) =>
  text
    .replace(/@(?=everyone|here)/gi, `@${ZWSP}`)
    .replace(/<(?=[@#]|a?:)/g, `<${ZWSP}`)
    .replaceAll("`", "'");

// Coupe à `max` unités UTF-16 sans séparer une paire de substitution.
function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  let out = "";
  for (const char of text) {
    if (out.length + char.length > max - 1) break;
    out += char;
  }
  return `${out}…`;
}

export function formatDiscordMessage(input: ContactInput): {
  content: string;
  allowed_mentions: { parse: [] };
} {
  const head = `**Contact (${input.lang})**\n\`\`\`\n`;
  const body = [
    `Nom : ${neutralize(input.name)}`,
    `Email : ${neutralize(input.email)}`,
    "",
  ].join("\n");
  const tail = "\n```";
  const room = LIMIT - head.length - body.length - tail.length;
  return {
    content: head + body + truncate(neutralize(input.message), room) + tail,
    allowed_mentions: { parse: [] },
  };
}
