import type { ContentItem } from "@/lib/schemas/content";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";
import { Localized } from "./Localized";

type Project = Extract<ContentItem, { type: "project" }>;

export function ProjectCard({
  item,
  locale,
}: {
  item: Project;
  locale: Locale;
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="border border-foreground/30 p-4">
      <h2 className="font-bold">{item.title}</h2>
      <Localized text={item.text} locale={locale} />
      {item.tags && <p className="mt-2 text-sm">{item.tags.join(" · ")}</p>}
      <p className="mt-3 flex flex-wrap gap-4">
        {item.link && <ExternalLink href={item.link}>{t.source}</ExternalLink>}
        {item.site && (
          <ExternalLink href={item.site}>{t.openSite}</ExternalLink>
        )}
      </p>
    </article>
  );
}
