import type { Locale } from "../lib/i18n/locales";

const OTHER = { fr: "en", en: "fr" } as const;
// Nom de chaque langue dans sa propre langue : le texte visible sert de nom accessible.
const NAME = { fr: "Français", en: "English" } as const;

// Pointe vers l'accueil de l'autre langue ; la tâche 5 y ajoutera le chemin de la page courante.
export function LangSwitch({ locale }: { locale: Locale }) {
  const other = OTHER[locale];
  return (
    <a href={`/${other}/`} hrefLang={other} lang={other}>
      {NAME[other]}
    </a>
  );
}
