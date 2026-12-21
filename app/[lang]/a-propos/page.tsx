import { ExternalLink } from "@/components/ExternalLink";
import { Localized } from "@/components/Localized";
import { loadSiteContent } from "@/lib/content/load";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/a-propos">) {
  const lang = await localeFrom(params);
  return pageMetadata("a-propos/", getDictionary(lang).pages.about);
}

export default async function AboutPage({
  params,
}: PageProps<"/[lang]/a-propos">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const activities = loadSiteContent().items.filter(
    (i) => i.type === "activity",
  );
  return (
    <div className="page-width py-12">
      <h1 className="text-2xl font-bold">{t.pages.about}</h1>
      <p className="mt-4 max-w-[80ch]">{t.content.aboutIntro}</p>
      <h2 className="mb-4 mt-12 text-xl font-bold">{t.content.activities}</h2>
      {activities.length === 0 ? (
        <p>{t.content.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activities.map((a) => (
            <article key={a.id} className="border border-foreground/30 p-4">
              <h3 className="font-bold">{a.title}</h3>
              <Localized text={a.text} locale={lang} />
              {a.link && (
                <p className="mt-3">
                  <ExternalLink href={a.link}>
                    {new URL(a.link).hostname}
                  </ExternalLink>
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
