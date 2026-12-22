import type { ReactNode } from "react";
import {
  AboutText,
  Activities,
  CertificationsContent,
  ContactContent,
  filledSections,
  ProjectsContent,
  SecurityContent,
  SitesContent,
} from "@/components/sections";
import { Interests } from "@/components/Interests";
import { Neofetch } from "@/components/Neofetch";
import { Robot } from "@/components/Robot";
import { ScrambleTitle } from "@/components/Scramble";
import { SectionScroll } from "@/components/SectionScroll";
import { SlideLink } from "@/components/SlideLink";
import { Terminal } from "@/components/Terminal";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

// Titre d'onglet : qui, et de quoi parle le site.
export async function generateMetadata({ params }: PageProps<"/[lang]">) {
  const lang = await localeFrom(params);
  return {
    ...pageMetadata(""),
    title: `EZ3ki33l · ${getDictionary(lang).content.tagline}`,
  };
}

const button =
  "border border-foreground px-4 py-2 hover:bg-foreground hover:text-background";

function Title({ children }: { children: string }) {
  return (
    <h2 className="mb-4 text-3xl font-bold md:mb-8">
      <span aria-hidden="true" className="text-accent">
        ~/
      </span>
      <ScrambleTitle text={children} />
    </h2>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="screen">
      <div className="page-width">
        <Title>{title}</Title>
        {children}
      </div>
    </section>
  );
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const c = t.content;
  const has = filledSections();
  const slideButton =
    "mt-8 inline-flex items-center gap-3 border border-foreground px-4 py-2 hover:bg-foreground hover:text-background";
  return (
    <>
      <SectionScroll />

      {/* Premier écran : qui, quoi, et les deux actions. */}
      <section id="accueil" className="screen">
        <div className="page-width relative">
          <p className="max-w-[22ch] text-4xl font-bold leading-tight md:text-6xl">
            {c.motto}
            <span aria-hidden="true" className="cursor text-accent">
              ▊
            </span>
          </p>
          <h1 className="mt-8 text-lg">
            <span className="block font-bold">{c.displayName}</span>{" "}
            <span className="block">{c.tagline}</span>
          </h1>
          {/* div et non p : le terminal contient une fenêtre (dialog), interdite dans un paragraphe. */}
          <div className="mt-8 flex flex-wrap gap-4">
            <a href="#projets" className={button}>
              {c.seeProjects}
            </a>
            <a href="#contact" className={button}>
              {c.contactMe}
            </a>
            <Terminal locale={lang} className={button} />
          </div>
          <Robot locale={lang} />
        </div>
      </section>

      <Section id="interets" title={c.interestsTitle}>
        <Interests locale={lang} />
      </Section>

      {/* Deux panneaux côte à côte : on glisse vers la droite pour les activités, à gauche pour revenir. */}
      <section id="a-propos" className="screen">
        <div className="slider">
          <div id="a-propos-texte" tabIndex={-1}>
            <div className="page-width">
              <Title>{t.pages.about}</Title>
              <div className="xl:flex xl:items-start xl:justify-between xl:gap-12">
                <div>
                  <AboutText locale={lang} />
                </div>
                <Neofetch locale={lang} />
              </div>
              {has.activities && (
                <SlideLink
                  href="#activites"
                  className={`${slideButton} slide-next`}
                >
                  {c.activities}
                  <span aria-hidden="true">→</span>
                </SlideLink>
              )}
            </div>
          </div>
          {has.activities && (
            <div id="activites" tabIndex={-1}>
              <div className="page-width">
                <h3 className="mb-4 text-3xl font-bold md:mb-8">
                  <span aria-hidden="true" className="text-accent">
                    ~/
                  </span>
                  {c.activities}
                </h3>
                <Activities locale={lang} heading="h4" />
                <SlideLink href="#a-propos-texte" className={slideButton}>
                  <span aria-hidden="true">←</span>
                  {t.pages.about}
                </SlideLink>
              </div>
            </div>
          )}
        </div>
      </section>

      <Section id="projets" title={t.pages.projects}>
        <ProjectsContent locale={lang} heading="h3" />
      </Section>

      {has.sites && (
        <Section id="sites" title={t.pages.sites}>
          <SitesContent locale={lang} heading="h3" />
        </Section>
      )}

      {has.certifications && (
        <Section id="certifications" title={t.pages.certifications}>
          <CertificationsContent locale={lang} heading="h3" />
        </Section>
      )}

      <Section id="securite" title={t.pages.security}>
        <SecurityContent locale={lang} heading="h3" />
      </Section>

      <Section id="contact" title={t.pages.contact}>
        <ContactContent locale={lang} heading="h3" />
      </Section>
    </>
  );
}
