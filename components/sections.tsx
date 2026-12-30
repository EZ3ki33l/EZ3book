// Contenu de chaque rubrique de l'accueil (page unique).
// `heading` : niveau du premier sous-titre, h3 sous le titre d'une section.
import { AUDIT_LINKS, FEATURED_REPOS } from "@/content/config";
import { IDENTITY } from "@/content/identity";
import { readAscii } from "@/lib/ascii";
import { loadSiteContent } from "@/lib/content/load";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { CertificationCard } from "./CertificationCard";
import { ContactForm } from "./ContactForm";
import { ExternalLink } from "./ExternalLink";
import { Localized } from "./Localized";
import { ProjectCard } from "./ProjectCard";
import { RepoBrowser } from "./RepoBrowser";
import { toSites } from "@/lib/content/sites";
import { SiteCard } from "./SiteCard";
import { SlideNav } from "./SlideNav";

type Props = { locale: Locale; heading?: "h2" | "h3" };

// Rubriques qui ont du contenu : une rubrique vide n'est pas affichée, son lien du menu non plus.
export function filledSections() {
  const { items, repos } = loadSiteContent();
  return {
    sites: toSites(items, repos).length > 0,
    certifications: items.some((i) => i.type === "certification"),
    activities: items.some((i) => i.type === "activity"),
  };
}

export function AboutText({ locale }: { locale: Locale }) {
  return (
    <div className="space-y-4 text-lg leading-relaxed">
      {getDictionary(locale).content.aboutIntro.map((paragraph) => (
        <p key={paragraph} className="max-w-[65ch]">
          {paragraph}
        </p>
      ))}
    </div>
  );
}

// `heading` : niveau du titre de chaque activité.
export function Activities({
  locale,
  heading: Heading = "h3",
}: {
  locale: Locale;
  heading?: "h3" | "h4";
}) {
  // Jamais vide : la section n'est affichée qu'avec du contenu (filledSections).
  const activities = loadSiteContent().items.filter(
    (i) => i.type === "activity",
  );
  return (
    <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
      {activities.map((a) => (
        <article key={a.id} className="border-l-2 border-accent pl-4">
          <Heading className="font-bold">{a.title}</Heading>
          <Localized text={a.text} locale={locale} />
          {a.link && (
            <p className="mt-2">
              <ExternalLink href={a.link}>
                {new URL(a.link).hostname}
              </ExternalLink>
            </p>
          )}
        </article>
      ))}
    </div>
  );
}

export function ProjectsContent({ locale, heading: Heading = "h2" }: Props) {
  const t = getDictionary(locale).content;
  const { items, repos, reposStale } = loadSiteContent();
  const projects = items.filter((i) => i.type === "project");
  // Dans l'ordre de FEATURED_REPOS ; un dépôt absent de GitHub (renommé, privé) est ignoré.
  const featured = FEATURED_REPOS.flatMap((name) =>
    repos.filter((r) => r.fullName.toLowerCase() === name.toLowerCase()),
  );
  if (projects.length === 0 && repos.length === 0) return <p>{t.empty}</p>;
  return (
    <RepoBrowser
      repos={[...featured, ...repos.filter((r) => !featured.includes(r))]}
      locale={locale}
      heading={Heading}
      notice={reposStale && <p className="mb-3 text-sm">{t.reposStale}</p>}
      cards={
        projects.length > 0 && (
          <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 md:grid-cols-3">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                item={p}
                locale={locale}
                heading={Heading}
              />
            ))}
          </div>
        )
      }
    />
  );
}

export function SitesContent({ locale, heading = "h2" }: Props) {
  const { items, repos } = loadSiteContent();
  const sites = toSites(items, repos);
  const panels = sites.map((p, i) => ({ id: `site-${i + 1}`, label: p.title }));
  return (
    // Un site par panneau. Marges de 1 : le contour du focus n'est pas coupé au bord du slider.
    <div className="slider -m-1">
      {sites.map((p, i) => (
        <div
          key={p.id}
          id={`site-${i + 1}`}
          tabIndex={-1}
          className="flex flex-col justify-between p-1"
        >
          <SiteCard item={p} locale={locale} heading={heading} />
          {sites.length > 1 && (
            <SlideNav
              previous={i > 0 ? panels.at(i - 1) : undefined}
              next={panels.at(i + 1)}
              position={`${i + 1} / ${sites.length}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export function CertificationsContent({ locale, heading = "h2" }: Props) {
  const certifications = loadSiteContent()
    .items.filter((i) => i.type === "certification")
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {certifications.map((c) => (
        <CertificationCard
          key={c.id}
          item={c}
          locale={locale}
          heading={heading}
        />
      ))}
    </div>
  );
}

export function SecurityContent({ locale, heading: Heading = "h2" }: Props) {
  const s = getDictionary(locale).security;
  const subtitle = "mb-3 text-xl font-bold";
  const [first, ...steps] = s.reportSteps;
  // Le lien remplace les mots « le formulaire de contact » de la première étape.
  const [before, after] = first.split(s.reportContactLink);
  return (
    <>
      <p className="max-w-[70ch]">{s.intro}</p>
      <p className="mt-3">
        {s.audits
          .split(/(Mozilla Observatory|SSL Labs|securityheaders\.com)/)
          .map((part) => {
            const href = AUDIT_LINKS.get(part);
            return href ? (
              <ExternalLink key={part} href={href}>
                {part}
              </ExternalLink>
            ) : (
              part
            );
          })}
      </p>

      <Heading className={`${subtitle} mt-8`}>{s.measuresTitle}</Heading>
      <dl className="grid gap-x-10 gap-y-5 md:grid-cols-2 xl:grid-cols-4">
        {s.measures.map((m) => (
          <div key={m.label} className="border-l-2 border-accent pl-4">
            <dt className="font-bold">{m.label}</dt>
            <dd className="mt-1 text-foreground/80">{m.text}</dd>
          </div>
        ))}
      </dl>

      {/* Signalement et clé côte à côte sur grand écran : la section tient dans l'écran. */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <div>
          <Heading className={subtitle}>{s.reportTitle}</Heading>
          <ol className="max-w-[70ch] list-decimal space-y-2 pl-6">
            <li>
              {before}
              <a href={`/${locale}/#contact`} className="underline">
                {s.reportContactLink}
              </a>
              {after}
            </li>
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 text-foreground/80">
            {s.securityTxt}{" "}
            <a href="/.well-known/security.txt" className="underline">
              security.txt
            </a>
            .
          </p>
        </div>
        <div>
          <Heading className={subtitle}>{s.pgpTitle}</Heading>
          <div className="w-fit max-w-full border border-foreground/30 p-4">
            <p className="text-sm text-foreground/70">{s.pgpFingerprint}</p>
            {/* Deux moitiés de cinq groupes, comme gpg l'affiche : jamais coupées au milieu. */}
            <p className="mt-1 font-bold">
              <code className="flex flex-wrap gap-x-[2ch]">
                {[0, 5].map((start) => (
                  <span key={start} className="whitespace-nowrap">
                    {IDENTITY.pgpFingerprint
                      .split(" ")
                      .slice(start, start + 5)
                      .join(" ")}
                  </span>
                ))}
              </code>
            </p>
            <p className="mt-3">
              <a href="/pgp-key.asc" download className="underline">
                {s.pgpDownload}
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

export function ContactContent({ locale, heading: Heading = "h2" }: Props) {
  const t = getDictionary(locale).contactPage;
  const [before, after] = t.securityHint.split(t.securityLink);
  return (
    <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[3fr_2fr]">
      <ContactForm locale={locale} />
      <div>
        {/* Grand écran seulement : ailleurs, la section ne tiendrait plus dans l'écran. */}
        <pre
          aria-hidden="true"
          className="mb-6 hidden max-w-full overflow-hidden leading-tight whitespace-pre text-accent lg:block"
        >
          {readAscii("hello").wide.trimEnd()}
          <span className="cursor">▊</span>
        </pre>
        <Heading className="mb-1 text-lg font-bold lg:mb-3 lg:text-xl">
          {t.otherWays}
        </Heading>
        <p>
          <ExternalLink href={`https://github.com/${IDENTITY.handle}`}>
            {t.github}
          </ExternalLink>
        </p>
        <p className="mt-2 max-w-[45ch] text-sm text-foreground/80 lg:mt-4 lg:text-base">
          {before}
          <a href={`/${locale}/#securite`} className="underline">
            {t.securityLink}
          </a>
          {after}
        </p>
      </div>
    </div>
  );
}
