import type { Locale } from "../i18n/locales.ts";
import type { Repo } from "./types.ts";

// Part de chaque langage dans le code du dépôt (de 0 à 1).
export const shares = (languages: Repo["languages"]) => {
  const total = languages.reduce((sum, l) => sum + l.bytes, 0) || 1;
  return languages.map((l) => ({ name: l.name, share: l.bytes / total }));
};

// Une part non nulle qui s'arrondirait à 0 s'affiche « < 0,1 % ».
export const percent = (share: number, locale: Locale) => {
  const format = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format;
  return share > 0 && share < 0.0005 ? `< ${format(0.001)}` : format(share);
};
