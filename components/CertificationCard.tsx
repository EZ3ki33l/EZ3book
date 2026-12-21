import type { ContentItem } from "@/lib/schemas/content";
import { formatMonth } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";
import { Localized } from "./Localized";

type Certification = Extract<ContentItem, { type: "certification" }>;

export function CertificationCard({
  item,
  locale,
}: {
  item: Certification;
  locale: Locale;
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="border border-foreground/30 p-4">
      <h2 className="font-bold">{item.title}</h2>
      <p className="text-sm">
        {t.issuedBy} {item.issuer} · {formatMonth(item.date, locale)}
      </p>
      <Localized text={item.text} locale={locale} />
      <p className="mt-3">
        <ExternalLink href={item.link}>{t.verify}</ExternalLink>
      </p>
    </article>
  );
}
