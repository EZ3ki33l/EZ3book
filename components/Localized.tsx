import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { pickLocalized, type LocalizedText } from "@/lib/i18n/pick";

export function Localized({
  text,
  locale,
}: {
  text: LocalizedText;
  locale: Locale;
}) {
  const { value, fallback } = pickLocalized(text, locale);
  return (
    <>
      <p
        lang={fallback ? (locale === "fr" ? "en" : "fr") : undefined}
        className="mt-2 text-foreground/70"
      >
        {value}
      </p>
      {fallback && (
        <p className="text-sm text-foreground/70">
          {getDictionary(locale).fallbackNotice}
        </p>
      )}
    </>
  );
}
