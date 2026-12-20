import type { z } from "zod";
import type { LocalizedTextSchema } from "../schemas/content";
import type { Locale } from "./locales";

export type LocalizedText = z.output<typeof LocalizedTextSchema>;

// Le schéma garantit au moins une langue ; `fallback` signale la langue de remplacement.
export function pickLocalized(
  text: LocalizedText,
  locale: Locale,
): { value: string; fallback: boolean } {
  const wanted = text[locale];
  if (wanted !== undefined) return { value: wanted, fallback: false };
  return { value: text[locale === "fr" ? "en" : "fr"] ?? "", fallback: true };
}
