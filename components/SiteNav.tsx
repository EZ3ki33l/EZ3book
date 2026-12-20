import { getDictionary } from "@/lib/i18n/get-dictionary";
import { Locale } from "@/lib/i18n/locales";

export function SiteNav({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).nav;
  return (
    <nav aria-label={t.label} className="flex flex-wrap gap-4">
      <a href="#projets">{t.projects}</a>
      <a href="#sites">{t.sites}</a>
      <a href="#certifications">{t.certifications}</a>
      <a href="#a-propos">{t.about}</a>
      <a href="#contact">{t.contact}</a>
    </nav>
  );
}
