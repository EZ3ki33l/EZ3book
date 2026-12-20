export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";

export const hasLocale = (value: string): value is Locale =>
  (LOCALES as readonly string[]).includes(value);

// Même règle que nginx (tâche 12) : seule la première langue compte, `en*` donne l'anglais, tout le reste le français.
// shortcut: ignore les langues suivantes et les poids q, à revoir si besoin.
export const localeFromLanguages = (languages: readonly string[]): Locale =>
  languages[0]?.toLowerCase().startsWith("en") ? "en" : DEFAULT_LOCALE;
