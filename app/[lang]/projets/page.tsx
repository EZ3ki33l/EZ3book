import { ExternalLink } from "@/components/ExternalLink";
import { ProjectCard } from "@/components/ProjectCard";
import { loadSiteContent } from "@/lib/content/load";
import { formatDay } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/projets">) {
  const lang = await localeFrom(params);
  return pageMetadata("projets/", getDictionary(lang).pages.projects);
}

export default async function ProjectsPage({
  params,
}: PageProps<"/[lang]/projets">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const { items, repos, reposStale } = loadSiteContent();
  const projects = items.filter((i) => i.type === "project");
  return (
    <div className="page-width py-12">
      <h1 className="mb-6 text-2xl font-bold">{t.pages.projects}</h1>
      {projects.length === 0 ? (
        <p>{t.content.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <ProjectCard key={p.id} item={p} locale={lang} />
          ))}
        </div>
      )}
      <h2 className="mb-2 mt-12 text-xl font-bold">{t.content.repos}</h2>
      {reposStale && <p className="text-sm">{t.content.reposStale}</p>}
      <ul className="space-y-3">
        {repos.map((r) => (
          <li key={r.fullName}>
            <ExternalLink href={r.htmlUrl}>{r.name}</ExternalLink>
            {r.description && <span> : {r.description}</span>}
            <span className="block text-sm text-foreground/70">
              {[
                r.language,
                `${r.stars} ${t.content.stars}`,
                `${t.content.lastPush} ${formatDay(r.pushedAt, lang)}`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
