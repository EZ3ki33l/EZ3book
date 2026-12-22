import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { filledSections } from "./sections";

export function SiteNav({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).nav;
  const has = filledSections();
  return (
    // <a> et non <Link> : ce dernier ne redéfile pas vers l'ancre déjà présente dans l'adresse.
    // Téléphone : une seule ligne sous le logo, qui défile de côté si elle déborde (marge pour le contour du focus).
    <nav
      aria-label={t.label}
      className="flex gap-4 whitespace-nowrap max-sm:order-last max-sm:gap-3 max-sm:text-sm max-sm:-mx-1 max-sm:w-[calc(100%+0.5rem)] max-sm:overflow-x-auto max-sm:p-1 sm:flex-wrap"
    >
      <a href={`/${locale}/#a-propos`}>{t.about}</a>
      <a href={`/${locale}/#projets`}>{t.projects}</a>
      {has.sites && <a href={`/${locale}/#sites`}>{t.sites}</a>}
      {has.certifications && (
        <a href={`/${locale}/#certifications`}>{t.certifications}</a>
      )}
      <a href={`/${locale}/#contact`}>{t.contact}</a>
    </nav>
  );
}
