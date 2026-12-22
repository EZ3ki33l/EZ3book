import type { LocalizedText } from "../i18n/pick.ts";
import type { ContentItem } from "../schemas/content.ts";
import { SITE_ORIGIN } from "../site.ts";
import type { Repo } from "./types.ts";

// `slug` : nom de la capture (public/shots/<slug>.png), toujours [a-z0-9-].
export type Site = {
  id: string;
  slug: string;
  title: string;
  text?: LocalizedText;
  site: string;
};

const sameUrl = (url: string) => url.replace(/\/+$/, "");

// Sites publiés : les projets Discord qui ont une adresse, puis les dépôts GitHub qui ont une page
// d'accueil (description en français, seule langue de GitHub). Une adresse déjà décrite sur Discord
// n'est pas reprise depuis GitHub, ni celle de ce site.
export function toSites(items: ContentItem[], repos: Repo[]): Site[] {
  const fromItems = items.flatMap((i) =>
    i.type === "project" && i.site ? [{ ...i, site: i.site }] : [],
  );
  const known = new Set([
    sameUrl(SITE_ORIGIN),
    ...fromItems.map((s) => sameUrl(s.site)),
  ]);
  const fromRepos = repos.flatMap((r) =>
    r.homepage && !known.has(sameUrl(r.homepage))
      ? [
          {
            id: r.fullName,
            slug: r.name.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
            title: r.name,
            text: r.description ? { fr: r.description } : undefined,
            site: r.homepage,
          },
        ]
      : [],
  );
  return [...fromItems, ...fromRepos];
}
