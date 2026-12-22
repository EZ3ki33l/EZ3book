import { percent, shares } from "@/lib/content/languages";
import type { Repo } from "@/lib/content/types";
import { formatDay } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";

// Carte d'un dépôt mis en avant (content/config.ts), à côté des projets écrits à la main.
export function RepoCard({
  repo: r,
  locale,
  heading: Heading = "h2",
}: {
  repo: Repo;
  locale: Locale;
  heading?: "h2" | "h3";
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="border-l-2 border-accent pl-4">
      <Heading className="text-lg font-bold">{r.name}</Heading>
      {r.description && <p className="text-foreground/80">{r.description}</p>}
      {r.languages.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 text-sm">
          {shares(r.languages)
            .slice(0, 3)
            .map(({ name, share }) => (
              <li key={name}>
                {name}{" "}
                <span className="text-foreground/70">
                  {percent(share, locale)}
                </span>
              </li>
            ))}
        </ul>
      )}
      <p className="mt-2 text-sm text-foreground/70">
        {t.lastPush} {formatDay(r.pushedAt, locale)}
      </p>
      <p className="mt-3 flex flex-wrap gap-4">
        <ExternalLink href={r.htmlUrl}>{t.source}</ExternalLink>
        {r.homepage && (
          <ExternalLink href={r.homepage}>{t.openSite}</ExternalLink>
        )}
      </p>
    </article>
  );
}
