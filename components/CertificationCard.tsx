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
  heading: Heading = "h2",
}: {
  item: Certification;
  locale: Locale;
  heading?: "h2" | "h3";
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="border-l-2 border-accent pl-4">
      <Heading className="text-lg font-bold">{item.title}</Heading>
      <p className="text-sm text-foreground/70">
        {t.issuedBy} {item.issuer}, {formatMonth(item.date, locale)}
      </p>
      <Localized text={item.text} locale={locale} />
      <p className="mt-3">
        <ExternalLink href={item.link}>{t.verify}</ExternalLink>
      </p>
    </article>
  );
}
