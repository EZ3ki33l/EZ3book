import { expect, test } from "vitest";
import { toSites } from "../../lib/content/sites.ts";
import { RepoSchema } from "../../lib/content/types.ts";
import type { ContentItem } from "../../lib/schemas/content.ts";

const repo = (name: string, homepage: string | null, description = null) =>
  RepoSchema.parse({
    name,
    fullName: `EZ3ki33l/${name}`,
    description,
    language: null,
    stars: 0,
    pushedAt: "2026-12-01T10:00:00.000Z",
    htmlUrl: `https://github.com/EZ3ki33l/${name}`,
    homepage,
  });

const item = {
  id: "1",
  version: 1,
  type: "project",
  slug: "listing",
  title: "Listing",
  source: "github:EZ3ki33l/listing",
  text: { fr: "Fiche Discord" },
  site: "https://listing.ez3ki33l.ovh/",
} as ContentItem;

test("un dépôt avec une page d'accueil devient un site, avec sa description en français", () => {
  const sites = toSites(
    [],
    [
      RepoSchema.parse({
        ...repo("My_Site.v2", "https://exemple.fr"),
        description: "Un site",
      }),
      repo("sans-site", null),
    ],
  );
  expect(sites).toEqual([
    {
      id: "EZ3ki33l/My_Site.v2",
      slug: "my-site-v2",
      title: "My_Site.v2",
      text: { fr: "Un site" },
      site: "https://exemple.fr",
    },
  ]);
});

test("une adresse déjà décrite sur Discord n'est pas reprise depuis GitHub, au slash final près", () => {
  const sites = toSites(
    [item],
    [repo("listing", "https://listing.ez3ki33l.ovh")],
  );
  expect(sites.map((s) => s.text)).toEqual([{ fr: "Fiche Discord" }]);
});

test("ce site ne se liste pas lui-même, au slash final près", () => {
  expect(toSites([], [repo("EZ3book", "https://ez3ki33l.ovh/")])).toEqual([]);
});
