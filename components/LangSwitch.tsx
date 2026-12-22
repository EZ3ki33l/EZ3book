"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/locales";

const OTHER = { fr: "en", en: "fr" } as const;
// Nom de chaque langue dans sa propre langue : lu à la suite de « Fr / En » par les lecteurs d'écran.
const NAME = { fr: "Français", en: "English" } as const;

// Garde la page courante en changeant de langue (/fr/confidentialite/ -> /en/confidentialite/) et, sur
// l'accueil, la section au milieu de l'écran (/fr/#contact -> /en/#contact). <a> et non <Link> :
// l'ancre se calcule au moment du clic. Un lien et non role="switch" : il mène à une autre page, s'ouvre
// dans un onglet et marche sans JavaScript.
export function LangSwitch({ locale }: { locale: Locale }) {
  const other = OTHER[locale];
  const path = usePathname();
  return (
    <a
      href={path.replace(/^\/(fr|en)\//, `/${other}/`)}
      hrefLang={other}
      className="lang-switch py-1 text-xs whitespace-nowrap"
      onClick={async (event) => {
        const link = event.currentTarget;
        const here = [
          ...document.querySelectorAll("main > section.screen[id]"),
        ].find((s) => {
          const { top, bottom } = s.getBoundingClientRect();
          return top <= innerHeight / 2 && bottom > innerHeight / 2;
        });
        link.hash = here && here.id !== "accueil" ? here.id : "";
        // Nouvel onglet ou nouvelle fenêtre : le navigateur s'en charge.
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        // La page change à la fin du glitch, ou tout de suite si les animations sont réduites.
        link.dataset.glitch = "";
        await Promise.allSettled(link.getAnimations().map((a) => a.finished));
        delete link.dataset.glitch;
        location.assign(link.href);
      }}
    >
      <span data-on={locale === "fr" || undefined}>Fr</span>
      {" / "}
      <span data-on={locale === "en" || undefined}>En</span>
      <span className="sr-only" lang={other}>
        {" "}
        {NAME[other]}
      </span>
    </a>
  );
}
