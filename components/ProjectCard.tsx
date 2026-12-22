import type { ContentItem } from "@/lib/schemas/content";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";
import { Localized } from "./Localized";

type Project = Extract<ContentItem, { type: "project" }>;

export function ProjectCard({
  item,
  locale,
  heading: Heading = "h2",
}: {
  item: Project;
  locale: Locale;
  heading?: "h2" | "h3";
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="border-l-2 border-accent pl-4">
      <Heading className="text-lg font-bold">{item.title}</Heading>
      <Localized text={item.text} locale={locale} />
      {item.tags && (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {item.tags.map((tag) => (
            <li key={tag} className="border border-foreground/30 px-2">
              {tag}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 flex flex-wrap gap-4">
        {item.link && <ExternalLink href={item.link}>{t.source}</ExternalLink>}
        {item.site && (
          <ExternalLink href={item.site}>{t.openSite}</ExternalLink>
        )}
      </p>
    </article>
  );
}
