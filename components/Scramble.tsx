"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { glitch, scramble } from "@/lib/scramble";

// Fin de la dernière déchirure, avec une marge : pendant l'effet, le logo change de taille, et la souris
// qui en sort puis y rentre le relancerait sans fin.
let calmUntil = 0;
const tear = (root: Element) => {
  const now = performance.now();
  if (now < calmUntil) return;
  calmUntil = now + 600;
  for (const pre of root.querySelectorAll("pre"))
    if (pre.firstChild instanceof Text) glitch(pre.firstChild, 300);
};

// Logo de l'en-tête : ses bannières se déchirent une fois après l'intro (1,2 s), puis à chaque survol.
export function LogoGlitch({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const later = setTimeout(() => tear(ref.current!), 1300);
    return () => clearTimeout(later);
  }, []);
  return (
    <div ref={ref} onPointerEnter={(event) => tear(event.currentTarget)}>
      {children}
    </div>
  );
}

// Titre de section : brouillé à chaque arrivée de sa section (data-in, posé par SectionScroll). Les
// lecteurs d'écran lisent la copie fixe.
export function ScrambleTitle({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const span = ref.current!;
    const section = span.closest(".screen");
    if (!section) return;
    const observer = new MutationObserver(() => {
      if (section.hasAttribute("data-in") && span.firstChild instanceof Text)
        scramble(span.firstChild, 500);
    });
    observer.observe(section, { attributeFilter: ["data-in"] });
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <span ref={ref} aria-hidden="true">
        {text}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
