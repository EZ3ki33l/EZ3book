"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Repo } from "@/lib/content/types";
import { percent, shares } from "@/lib/content/languages";
import { formatDay } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";
import { slideTo } from "./SlideLink";
import { SlideNav } from "./SlideNav";

// Dépôts par panneau : la liste tient dans l'écran d'un portable.
const PER_PAGE = 4;

// Barre en caractères : la CSP interdit les attributs style, donc pas de largeur calculée en CSS.
const BAR_CELLS = 15;
const bar = (share: number) => {
  const full = Math.round(share * BAR_CELLS);
  return "█".repeat(full) + "░".repeat(BAR_CELLS - full);
};

// Panneaux côte à côte : le tableau des dépôts par pages, les cartes, puis le détail du dépôt cliqué.
// Ce dernier n'existe qu'après un clic : sans JavaScript, il reste le tableau et ses liens vers GitHub.
export function RepoBrowser({
  repos,
  locale,
  heading: Heading,
  notice,
  cards,
}: {
  repos: Repo[];
  locale: Locale;
  heading: "h2" | "h3";
  // Au-dessus de chaque page du tableau.
  notice: ReactNode;
  // Projets écrits sur Discord, dans un dernier panneau ; rien s'il n'y en a pas.
  cards: ReactNode;
}) {
  const t = getDictionary(locale).content;
  const pages = Array.from(
    { length: Math.ceil(repos.length / PER_PAGE) },
    (_, i) => repos.slice(i * PER_PAGE, (i + 1) * PER_PAGE),
  );
  const total = pages.length + (cards ? 1 : 0);
  const nav = (i: number) =>
    total > 1 && (
      <SlideNav
        previous={i > 0 ? { id: `projets-${i}`, label: t.previous } : undefined}
        next={
          i + 1 < total ? { id: `projets-${i + 2}`, label: t.next } : undefined
        }
        position={`${i + 1} / ${total}`}
      />
    );
  const Sub = Heading === "h2" ? "h3" : "h4";
  const [selected, setSelected] = useState<Repo | null>(null);
  // Adresse au moment où la fiche a été ouverte (voir onPop).
  const openedAt = useRef("");
  // Page du tableau d'où la fiche a été ouverte : on y revient.
  const openedFrom = useRef("");
  const open = (repo: Repo) => {
    // Le panneau doit être rendu avant de glisser vers lui.
    flushSync(() => setSelected(repo));
    openedFrom.current = `projets-${Math.floor(repos.indexOf(repo) / PER_PAGE) + 1}`;
    const panel = document.getElementById("depot-detail");
    if (!panel || !slideTo(panel)) return;
    // Une entrée d'historique par fiche ouverte (même adresse) : le bouton Retour du navigateur ramène au tableau.
    if (history.state?.depot)
      history.replaceState({ depot: repo.fullName }, "");
    else {
      openedAt.current = location.href;
      history.pushState({ depot: repo.fullName }, "");
    }
  };
  const toList = () => {
    const list = document.getElementById(openedFrom.current);
    if (list) slideTo(list);
  };
  // Le bouton « Tous les dépôts » repasse par l'historique, pour que Retour ne rouvre rien.
  const back = () => (history.state?.depot ? history.back() : toList());
  useEffect(() => {
    // Un changement d'ancre (menu) déclenche aussi popstate : seul le retour à l'adresse d'ouverture,
    // sans fiche dans l'état, ramène au tableau. Un tour plus tard : le navigateur retraite l'ancre de
    // l'adresse après popstate, et ôterait le focus posé par slideTo.
    const onPop = () => {
      if (!history.state?.depot && location.href === openedAt.current)
        setTimeout(toList);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  return (
    // Marges de 1 : le contour du focus n'est pas coupé au bord du slider.
    <div
      className="slider -m-1"
      // De retour sur une page du tableau, la fiche est retirée : plus haute que l'écran, elle
      // étirerait toute la section.
      onScrollEnd={({ currentTarget: slider }) => {
        const panel = document.getElementById("depot-detail");
        if (
          panel &&
          slider.scrollLeft < panel.offsetLeft - slider.clientWidth / 2
        )
          setSelected(null);
      }}
    >
      {pages.map((page, i) => (
        <div key={i} id={`projets-${i + 1}`} tabIndex={-1} className="p-1">
          {notice}
          <table className="w-full text-left">
            <caption className="sr-only">{t.repos}</caption>
            <thead className="text-sm text-foreground/70">
              <tr className="border-b border-foreground/30">
                <th className="py-2 pr-4 font-normal">{t.repoName}</th>
                <th className="hidden py-2 pr-4 font-normal sm:table-cell">
                  {t.repoLanguage}
                </th>
                <th className="py-2 pr-4 font-normal">{t.lastPush}</th>
                <th className="py-2 font-normal">
                  <span className="sr-only">{t.repoDetails}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {page.map((r) => (
                <tr
                  key={r.fullName}
                  // Souris seulement : au clavier, le bouton de la dernière colonne fait la même chose.
                  onClick={(event) => {
                    if (!(event.target as Element).closest("a, button"))
                      open(r);
                  }}
                  className="cursor-pointer border-b border-foreground/15 hover:bg-foreground/5"
                >
                  <td className="py-2 pr-4 align-top">
                    <ExternalLink href={r.htmlUrl}>{r.name}</ExternalLink>
                    {r.description && (
                      <span className="hidden text-sm text-foreground/70 sm:line-clamp-2">
                        {r.description}
                      </span>
                    )}
                  </td>
                  <td className="hidden py-2 pr-4 align-top sm:table-cell">
                    {r.language ?? "-"}
                  </td>
                  <td className="py-2 pr-4 align-top whitespace-nowrap">
                    {formatDay(r.pushedAt, locale)}
                  </td>
                  <td className="py-2 align-top">
                    <button
                      type="button"
                      onClick={() => open(r)}
                      className="min-h-10 min-w-10 text-2xl text-accent hover:bg-foreground/10"
                    >
                      <span aria-hidden="true">→</span>
                      <span className="sr-only">
                        {t.repoDetails} {r.name}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {nav(i)}
        </div>
      ))}

      {cards && (
        <div id={`projets-${total}`} tabIndex={-1} className="p-1">
          {cards}
          {nav(total - 1)}
        </div>
      )}

      {selected && (
        <div id="depot-detail" tabIndex={-1} className="p-1">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <button
              type="button"
              onClick={back}
              className="inline-flex items-center gap-3 border border-foreground px-4 py-2 hover:bg-foreground hover:text-background"
            >
              <span aria-hidden="true">←</span>
              {t.repoAll}
            </button>
            <Heading className="min-w-0 text-2xl font-bold break-words">
              <span aria-hidden="true" className="text-accent">
                ~/
              </span>
              {selected.name}
            </Heading>
            <p className="flex flex-wrap gap-x-6 gap-y-1 sm:ml-auto">
              <ExternalLink href={selected.htmlUrl}>
                {t.repoGithub}
              </ExternalLink>
              {selected.homepage && (
                <ExternalLink href={selected.homepage}>
                  {t.openSite}
                </ExternalLink>
              )}
            </p>
          </div>
          {selected.description && (
            <p className="mt-2 max-w-[65ch] text-foreground/80">
              {selected.description}
            </p>
          )}
          {selected.topics.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2 text-sm">
              {selected.topics.map((topic) => (
                <li key={topic} className="border border-foreground/30 px-2">
                  {topic}
                </li>
              ))}
            </ul>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 border-y border-foreground/20 py-4 sm:grid-cols-3 xl:grid-cols-6">
            {(
              [
                // Sans répartition (GitHub n'a pas répondu), le langage principal seul.
                ...(selected.languages.length === 0
                  ? [[t.repoLanguage, selected.language] as const]
                  : []),
                [
                  t.repoCreated,
                  selected.createdAt && formatDay(selected.createdAt, locale),
                ],
                [t.lastPush, formatDay(selected.pushedAt, locale)],
                [
                  t.repoLicense,
                  // Nom donné par GitHub à une licence qu'il ne reconnaît pas.
                  selected.license === "Other"
                    ? t.repoLicenseOther
                    : selected.license,
                ],
                [t.stars, selected.stars],
                [t.repoForks, selected.forks],
                [t.repoIssues, selected.openIssues],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-foreground/70">{label}</dt>
                <dd className="mt-1 font-bold break-words">{value ?? "-"}</dd>
              </div>
            ))}
          </dl>

          {/* Les deux colonnes partent de la même ligne ; sur téléphone, elles s'empilent. */}
          <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[2fr_3fr]">
            {selected.languages.length > 0 && (
              <div>
                <Sub className="mb-3 font-bold">{t.repoLanguages}</Sub>
                <ul className="w-fit max-w-full space-y-1">
                  {shares(selected.languages).map(({ name, share }) => (
                    <li
                      key={name}
                      className="grid grid-cols-[minmax(0,10ch)_auto_auto] items-baseline gap-x-3"
                    >
                      <span className="truncate">{name}</span>
                      <span aria-hidden="true" className="text-accent">
                        {bar(share)}
                      </span>
                      <span className="text-right">
                        {percent(share, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {selected.commits.length > 0 && (
              <div className="min-w-0">
                <Sub className="mb-3 font-bold">{t.repoCommits}</Sub>
                {/* Comme « git log --oneline » : sha court, message, date. Largeurs fixes pour aligner. */}
                <ol className="space-y-1">
                  {selected.commits.map((c) => (
                    <li
                      key={c.sha}
                      className="grid grid-cols-[minmax(0,1fr)_13ch] gap-x-4 sm:grid-cols-[7ch_minmax(0,1fr)_13ch]"
                    >
                      <code
                        aria-hidden="true"
                        className="hidden text-accent sm:block"
                      >
                        {c.sha.slice(0, 7)}
                      </code>
                      {/* Message coupé à l'écran, entier au survol. */}
                      <span className="truncate" title={c.message}>
                        <ExternalLink href={c.url}>{c.message}</ExternalLink>
                      </span>
                      <time
                        dateTime={c.date}
                        className="text-right whitespace-nowrap text-foreground/70"
                      >
                        {formatDay(c.date, locale)}
                      </time>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
