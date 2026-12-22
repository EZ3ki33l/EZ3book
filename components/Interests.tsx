"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { ExternalLink } from "./ExternalLink";

// Le temps de lire une explication.
const STEP_MS = 5000;

// Deuxième écran : les technos s'allument à tour de rôle, chacune avec ce que j'en fais et sa preuve.
// Onglets qui défilent seuls (motif APG du carrousel à onglets) : le survol met en pause, le focus et
// le clic arrêtent, le bouton reprend. Animations réduites : rien ne défile.
// Sans JavaScript, toutes les explications s'affichent (styles : .interest-panels).
export function Interests({ locale }: { locale: Locale }) {
  const c = getDictionary(locale).content;
  const items = c.interests;
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (
      !playing ||
      hovered ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = setInterval(
      () => setActive((i) => (i + 1) % items.length),
      STEP_MS,
    );
    return () => clearInterval(timer);
  }, [playing, hovered, items.length]);

  // Flèches, Début et Fin passent d'un onglet à l'autre, et le sélectionnent.
  const onKeyDown = (event: KeyboardEvent) => {
    const n = items.length;
    const to = (
      {
        ArrowRight: active + 1,
        ArrowDown: active + 1,
        ArrowLeft: active - 1 + n,
        ArrowUp: active - 1 + n,
        Home: 0,
        End: n - 1,
      } as Partial<Record<string, number>>
    )[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setActive(to % n);
    document.getElementById(`interet-${to % n}`)?.focus();
  };
  const stop = () => setPlaying(false);

  return (
    <div
      className="grid items-center gap-x-12 gap-y-6 md:grid-cols-[auto_minmax(0,1fr)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        role="tablist"
        aria-label={c.interestsTitle}
        onKeyDown={onKeyDown}
        onFocus={stop}
        className="words flex flex-wrap gap-x-4 font-bold md:flex-col"
      >
        {items.map((item, i) => (
          <button
            key={item.name}
            type="button"
            role="tab"
            id={`interet-${i}`}
            aria-selected={i === active}
            aria-controls={`interet-${i}-texte`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className="text-left text-dim hover:text-foreground aria-selected:text-accent"
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="max-w-[75ch] border border-foreground/30 p-4 md:p-6">
        <div className="interest-panels" onFocus={stop}>
          {items.map((item, i) => (
            <div
              key={item.name}
              role="tabpanel"
              id={`interet-${i}-texte`}
              aria-labelledby={`interet-${i}`}
              data-active={i === active || undefined}
            >
              <p aria-hidden="true" className="cmd text-accent">
                $ {item.command}
              </p>
              <p className="mt-3 max-w-[60ch] md:text-lg">{item.text}</p>
              <p className="mt-3">
                {item.href.startsWith("#") ? (
                  <a href={item.href} className="underline">
                    {item.link}
                  </a>
                ) : (
                  <ExternalLink href={item.href}>{item.link}</ExternalLink>
                )}
              </p>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="interest-toggle mt-4 text-sm text-foreground/70 underline"
        >
          {playing ? c.interestsPause : c.interestsPlay}
        </button>
      </div>
    </div>
  );
}
