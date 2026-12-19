import { z } from "zod";

const FORBIDDEN_CHARS =
  /[\p{Cc}\u200B-\u200F\uFEFF\u202A-\u202E\u2066-\u2069]/gu;

export function sanitizeText(
  input: string,
  opts: { multiline: boolean },
): string {
  return input
    .replace(FORBIDDEN_CHARS, (char) =>
      opts.multiline && char === "\n" ? char : "",
    )
    .normalize("NFC");
}

export function boundedText(
  min: number,
  max: number,
  opts: { multiline: boolean },
): z.ZodType<string> {
  return z
    .string()
    .transform((value) => sanitizeText(value, opts))
    .refine(
      (value) => {
        const length = [...value].length;
        return length >= min && length <= max;
      },
      { error: `Texte attendu entre ${min} et ${max} caractères` },
    );
}
