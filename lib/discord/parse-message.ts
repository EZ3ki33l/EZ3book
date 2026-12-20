import { ContentItemSchema } from "../schemas/content.ts";
import type { ContentItem } from "../schemas/content.ts";
import { sanitizeText } from "../schemas/text.ts";

export type ParseResult =
  { ok: true; item: ContentItem } | { ok: false; reasons: string[] };

const MAX_CHARS = 2000;
const TEXT_KEYS = new Set(["fr", "en"]);
// Clé du message -> champ du schéma. Toute autre clé est rejetée.
const FIELDS = new Map([
  ["type", "type"],
  ["version", "version"],
  ["titre", "title"],
  ["organisme", "issuer"],
  ["date", "date"],
  ["lien", "link"],
  ["site", "site"],
  ["slug", "slug"],
  ["source", "source"],
  ["etiquettes", "tags"],
  ["vedette", "featured"],
  ["fr", "fr"],
  ["en", "en"],
]);
const KEY_LINE = /^\s*([\p{L}\p{N}_-]{1,40})\s*:(.*)$/u;

export function parseMessage(content: string, messageId: string): ParseResult {
  if ([...content].length > MAX_CHARS)
    return { ok: false, reasons: ["message too long"] };

  const reasons: string[] = [];
  const values = new Map<string, string>();
  let textKey: string | null = null;

  for (const line of sanitizeText(content, { multiline: true }).split("\n")) {
    if (line.trim() === "") continue;
    const match = KEY_LINE.exec(line);
    if (!match) {
      if (textKey !== null)
        values.set(textKey, `${values.get(textKey)}\n${line.trim()}`);
      else reasons.push("line without key");
      continue;
    }
    const key = match[1].toLowerCase();
    textKey = null;
    if (!FIELDS.has(key)) reasons.push(`unknown key: ${key}`);
    else if (values.has(key)) reasons.push(`duplicate key: ${key}`);
    else {
      values.set(key, match[2].trim());
      if (TEXT_KEYS.has(key)) textKey = key;
    }
  }
  if (reasons.length > 0) return { ok: false, reasons };

  const raw: Record<string, unknown> = { id: messageId };
  const text: Record<string, string> = {};
  for (const [key, value] of values) {
    const field = FIELDS.get(key)!;
    // Les champs viennent de la table FIELDS, jamais du message : pas d'injection de clé.
    // eslint-disable-next-line security/detect-object-injection
    if (TEXT_KEYS.has(key)) text[field] = value;
    else if (field === "version") raw.version = Number(value);
    else if (field === "featured")
      raw.featured =
        value === "true" ? true : value === "false" ? false : value;
    else if (field === "tags")
      raw.tags = value
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    // eslint-disable-next-line security/detect-object-injection
    else raw[field] = value;
  }
  if (Object.keys(text).length > 0)
    raw[raw.type === "article" ? "summary" : "text"] = text;

  const result = ContentItemSchema.safeParse(raw);
  if (result.success) return { ok: true, item: result.data };
  return {
    ok: false,
    reasons: result.error.issues.map(
      (issue) => `${issue.path.join(".") || "message"}: ${issue.message}`,
    ),
  };
}
