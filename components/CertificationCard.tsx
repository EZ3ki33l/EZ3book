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
    <article className="flex items-start gap-4 border-l-2 border-accent pl-4">
      {item.badge && (
        // <img> et non next/image : voir SiteCard. alt vide : le titre à côté dit déjà la même chose.
        // eslint-disable-next-line @next/next/no-img-element -- export statique, images non optimisées
        <img
          loading="lazy"
          decoding="async"
          src={`/badges/${item.id}.png`}
          alt=""
          width={96}
          height={96}
          className="size-24 shrink-0 object-contain"
        />
      )}
      <div className="min-w-0">
        <Heading className="text-lg font-bold">{item.title}</Heading>
        <p className="text-sm text-foreground/70">
          {t.issuedBy} {item.issuer}, {formatMonth(item.date, locale)}
        </p>
        <Localized text={item.text} locale={locale} />
        <p className="mt-3">
          <ExternalLink href={item.link}>{t.verify}</ExternalLink>
        </p>
      </div>
    </article>
  );
}
