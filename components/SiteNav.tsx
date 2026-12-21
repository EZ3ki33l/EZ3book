import Link from "next/link";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

export function SiteNav({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).nav;
  return (
    <nav aria-label={t.label} className="flex flex-wrap gap-4">
      <Link href={`/${locale}/projets/`}>{t.projects}</Link>
      <Link href={`/${locale}/sites/`}>{t.sites}</Link>
      <Link href={`/${locale}/certifications/`}>{t.certifications}</Link>
      <Link href={`/${locale}/a-propos/`}>{t.about}</Link>
      <Link href={`/${locale}/contact/`}>{t.contact}</Link>
    </nav>
  );
}
