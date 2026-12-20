"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/locales";

const OTHER = { fr: "en", en: "fr" } as const;
// Nom de chaque langue dans sa propre langue : le texte visible sert de nom accessible.
const NAME = { fr: "Français", en: "English" } as const;

// Garde la page courante en changeant de langue : /fr/projets/ -> /en/projets/.
export function LangSwitch({ locale }: { locale: Locale }) {
  const other = OTHER[locale];
  const path = usePathname();
  return (
    <Link
      href={path.replace(/^\/(fr|en)\//, `/${other}/`)}
      hrefLang={other}
      lang={other}
    >
      {NAME[other]}
    </Link>
  );
}
