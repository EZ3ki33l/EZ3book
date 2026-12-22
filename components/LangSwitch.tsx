"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/locales";

const OTHER = { fr: "en", en: "fr" } as const;
// Nom de chaque langue dans sa propre langue : le texte visible sert de nom accessible.
const NAME = { fr: "Français", en: "English" } as const;

// Garde la page courante en changeant de langue (/fr/confidentialite/ -> /en/confidentialite/) et, sur
// l'accueil, la section au milieu de l'écran (/fr/#contact -> /en/#contact). <a> et non <Link> :
// l'ancre se calcule au moment du clic.
export function LangSwitch({ locale }: { locale: Locale }) {
  const other = OTHER[locale];
  const path = usePathname();
  return (
    <a
      href={path.replace(/^\/(fr|en)\//, `/${other}/`)}
      hrefLang={other}
      lang={other}
      onClick={(event) => {
        const here = [
          ...document.querySelectorAll("main > section.screen[id]"),
        ].find((s) => {
          const { top, bottom } = s.getBoundingClientRect();
          return top <= innerHeight / 2 && bottom > innerHeight / 2;
        });
        event.currentTarget.hash = here && here.id !== "accueil" ? here.id : "";
      }}
    >
      {NAME[other]}
    </a>
  );
}
