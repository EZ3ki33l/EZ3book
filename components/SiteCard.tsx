import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Site } from "@/lib/content/sites";
import { readAscii } from "@/lib/ascii";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { AsciiBlock } from "./AsciiBlock";
import { ExternalLink } from "./ExternalLink";
import { Localized } from "./Localized";

const hasShot = (slug: string) =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- slug toujours [a-z0-9-] (ProjectSchema, toSites)
  existsSync(join(process.cwd(), "public/shots", `${slug}.png`));

export function SiteCard({
  item: p,
  locale,
  heading: Heading = "h2",
}: {
  item: Site;
  locale: Locale;
  heading?: "h2" | "h3";
}) {
  const t = getDictionary(locale).content;
  return (
    <article className="grid items-center gap-x-8 gap-y-4 lg:grid-cols-[3fr_2fr]">
      {hasShot(p.slug) ? (
        // <img> et non next/image : ce dernier ajoute style="color:transparent", interdit par la CSP.
        // eslint-disable-next-line @next/next/no-img-element -- export statique, images non optimisées
        <img
          loading="lazy"
          decoding="async"
          src={`/shots/${p.slug}.png`}
          alt={`${t.capture} ${p.title}`}
          width={1280}
          height={720}
          className="site-shot h-auto w-full border border-foreground/30"
        />
      ) : (
        <AsciiBlock {...readAscii("no-shot")} label={t.noCapture} />
      )}
      <div className="border-l-2 border-accent pl-4">
        <Heading className="text-lg font-bold">{p.title}</Heading>
        {p.text && <Localized text={p.text} locale={locale} />}
        <p className="mt-3">
          <ExternalLink href={p.site}>{t.openSite}</ExternalLink>
        </p>
      </div>
    </article>
  );
}
