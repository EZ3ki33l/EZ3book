import { existsSync } from "node:fs";
import { join } from "node:path";
import { AsciiBlock } from "@/components/AsciiBlock";
import { ExternalLink } from "@/components/ExternalLink";
import { Localized } from "@/components/Localized";
import { readAscii } from "@/lib/ascii";
import { loadSiteContent } from "@/lib/content/load";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

const hasShot = (slug: string) =>
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- slug validé par ProjectSchema ([a-z0-9-])
  existsSync(join(process.cwd(), "public/shots", `${slug}.png`));

export async function generateMetadata({ params }: PageProps<"/[lang]/sites">) {
  const lang = await localeFrom(params);
  return pageMetadata("sites/", getDictionary(lang).pages.sites);
}

export default async function SitesPage({
  params,
}: PageProps<"/[lang]/sites">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const sites = loadSiteContent().items.flatMap((i) =>
    i.type === "project" && i.site ? [{ ...i, site: i.site }] : [],
  );
  return (
    <div className="page-width py-12">
      <h1 className="mb-6 text-2xl font-bold">{t.pages.sites}</h1>
      {sites.length === 0 ? (
        <p>{t.content.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {sites.map((p) => (
            <article key={p.id} className="border border-foreground/30 p-4">
              <h2 className="font-bold">
                <ExternalLink href={p.site}>{p.title}</ExternalLink>
              </h2>
              {hasShot(p.slug) ? (
                // <img> et non next/image : ce dernier ajoute style="color:transparent", interdit par la CSP.
                // eslint-disable-next-line @next/next/no-img-element -- export statique, images non optimisées
                <img
                  loading="lazy"
                  decoding="async"
                  src={`/shots/${p.slug}.png`}
                  alt={`${t.content.capture} ${p.title}`}
                  width={1280}
                  height={720}
                  className="mt-3 h-auto w-full"
                />
              ) : (
                <AsciiBlock
                  {...readAscii("no-shot")}
                  label={t.content.noCapture}
                />
              )}
              <Localized text={p.text} locale={lang} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
