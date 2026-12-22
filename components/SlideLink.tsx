"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Panneau d'un `.slider` sorti de l'écran : inerte, sinon Tab y entre et le navigateur fait glisser
// le slider tout seul (WCAG 2.4.3). Le panneau qui a le focus reste atteignable : on glisse vers lui.
// Sans JavaScript, rien n'est inerte : les ancres mènent aux deux panneaux.
const observers = new WeakMap<Element, IntersectionObserver>();
function watch(slider: HTMLElement) {
  let observer = observers.get(slider);
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries)
          (target as HTMLElement).inert =
            intersectionRatio < 0.5 && !target.contains(document.activeElement);
      },
      { root: slider, threshold: 0.5 },
    );
    observers.set(slider, observer);
  }
  // Observer deux fois le même panneau ne fait rien ; un panneau ajouté après coup (détail d'un dépôt) est pris ici.
  for (const panel of slider.children) observer.observe(panel);
}

// Fait glisser le `.slider` parent jusqu'au panneau.
export function slideTo(panel: HTMLElement): boolean {
  const slider = panel.closest<HTMLElement>(".slider");
  if (!slider) return false;
  watch(slider);
  panel.inert = false;
  slider.scrollTo({ left: panel.offsetLeft });
  // Début du panneau sorti de l'écran (section plus haute que l'écran, ou page Projets défilée) : on y remonte.
  const section = slider.closest(".screen") ?? slider;
  if (section.getBoundingClientRect().top < 0) section.scrollIntoView();
  // Le focus suit le glissement : clavier et lecteur d'écran arrivent sur le panneau.
  panel.focus({ preventScroll: true });
  return true;
}

// Lien vers un panneau d'un `.slider` : fait glisser le panneau voisin au lieu de sauter.
// Sans JavaScript, c'est une ancre ordinaire : le navigateur fait défiler jusqu'au panneau.
export function SlideLink({
  href,
  className,
  children,
}: {
  href: `#${string}`;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const slider = ref.current?.closest<HTMLElement>(".slider");
    if (slider) watch(slider);
  }, []);
  return (
    <a
      ref={ref}
      href={href}
      className={className}
      onClick={(event) => {
        const panel = document.querySelector<HTMLElement>(href);
        if (panel && slideTo(panel)) event.preventDefault();
      }}
    >
      {children}
    </a>
  );
}
