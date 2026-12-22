"use client";

import { useEffect } from "react";

// Durée d'un glissement : plus long que celui du navigateur, qui ne se règle pas.
const GLIDE_MS = 800;

// Un cran de molette mène à l'arrêt suivant, et les liens internes glissent jusqu'à leur cible. Le seul
// `scroll-snap` ne suffit pas : Chromium revient à l'arrêt le plus proche quand le suivant est loin.
// Tactile et clavier restent gérés par `scroll-snap`.
export function SectionScroll() {
  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    let jumpedAt = -GLIDE_MS;
    let seenAt = 0;
    let size = 0;

    const clamp = (y: number) =>
      Math.min(Math.max(y, 0), root.scrollHeight - innerHeight);
    const header = () =>
      parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    // Position de défilement qui amène l'élément sous l'en-tête.
    const topOf = (el: Element) =>
      clamp(
        el.getBoundingClientRect().top +
          scrollY -
          header() -
          (parseFloat(getComputedStyle(el).scrollMarginTop) || 0),
      );

    // Haut de chaque arrêt, et fin pour les sections plus hautes que l'écran.
    const stops = () =>
      [...document.querySelectorAll(".screen, footer")].map((el) => {
        const box = el.getBoundingClientRect();
        const top = topOf(el);
        const tall =
          el.matches(".screen") && box.height > innerHeight - header() + 1;
        return {
          top,
          end: tall ? clamp(box.bottom + scrollY - innerHeight) : top,
        };
      });

    // Glissement qui part vite et ralentit, comme un élan. L'aimantage est coupé le temps du trajet
    // (html[data-gliding]), sinon il tire la page vers les sections traversées.
    let frame = 0;
    const stopGlide = () => {
      cancelAnimationFrame(frame);
      root.removeAttribute("data-gliding");
    };
    const animate = (to: number, done?: () => void) => {
      const from = scrollY;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min((now - start) / GLIDE_MS, 1);
        const eased = 1 - (1 - t) ** 4;
        scrollTo({ top: from + (to - from) * eased, behavior: "instant" });
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          stopGlide();
          done?.();
        }
      };
      frame = requestAnimationFrame(step);
    };
    const glide = (to: number, done?: () => void) => {
      stopGlide();
      root.setAttribute("data-gliding", "");
      // Long trajet : les sections noires et blanches défileraient en clignotant. On coupe
      // jusqu'à un peu avant l'arrivée, puis on glisse sur la fin.
      if (Math.abs(to - scrollY) > innerHeight * 1.5)
        scrollTo({
          top: clamp(to - Math.sign(to - scrollY) * innerHeight * 0.6),
          behavior: "instant",
        });
      animate(to, done);
    };

    const onWheel = (event: WheelEvent) => {
      // L'élan d'un pavé tactile : des évènements rapprochés qui faiblissent.
      const inertia =
        event.timeStamp - seenAt < 50 && Math.abs(event.deltaY) <= size;
      seenAt = event.timeStamp;
      size = Math.abs(event.deltaY);
      const target = event.target as Element;
      if (
        reduced.matches ||
        event.ctrlKey ||
        !event.deltaY ||
        // Glissement horizontal (panneaux d'À propos) : le navigateur s'en charge.
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        (target.matches("textarea") &&
          target.scrollHeight > target.clientHeight)
      )
        return;
      if (root.hasAttribute("data-gliding")) {
        event.preventDefault();
        return;
      }

      const list = stops();
      const down = event.deltaY > 0;
      // À l'intérieur d'une section haute, on défile librement.
      if (
        list.some(({ top, end }) =>
          down
            ? scrollY >= top - 2 && scrollY < end - 2
            : scrollY > top + 2 && scrollY <= end + 2,
        )
      )
        return;
      const next = down
        ? list.find((s) => s.top > scrollY + 2)?.top
        : list.findLast((s) => s.end < scrollY - 2)?.end;
      if (next === undefined) return;

      event.preventDefault();
      if (inertia || event.timeStamp - jumpedAt < GLIDE_MS) return;
      jumpedAt = event.timeStamp;
      glide(next);
    };

    // Liens vers une ancre de cette page (menu, boutons) : même glissement, sans toucher à l'adresse.
    // Le focus passe sur la cible à l'arrivée : la touche Tab repart de là, comme après une ancre.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href*='#']");
      if (
        !(link instanceof HTMLAnchorElement) ||
        event.defaultPrevented ||
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.pathname !== location.pathname
      )
        return;
      const target = document.getElementById(
        decodeURIComponent(link.hash.slice(1)),
      );
      if (!target) return;
      event.preventDefault();
      const arrive = () => {
        if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      };
      if (!reduced.matches) return glide(topOf(target), arrive);
      scrollTo({ top: topOf(target), behavior: "instant" });
      arrive();
    };

    // Anime le contenu à chaque arrivée d'une section (styles : .screen[data-in]). Sans ce script,
    // tout reste affiché. Les marges ignorent les voisines qui ne font que toucher le bord.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          entry.target.toggleAttribute("data-in", entry.isIntersecting);
      },
      { rootMargin: "-20% 0px -2% 0px" },
    );
    for (const el of document.querySelectorAll(".screen")) observer.observe(el);

    // Section au milieu de l'écran : barre de défilement à ses couleurs (styles : html[data-inverse]),
    // et son lien du menu marqué aria-current (aucun pour les sections hors menu).
    const screens = [...document.querySelectorAll("main > section.screen")];
    const links = [
      ...document.querySelectorAll<HTMLAnchorElement>("header nav a"),
    ];
    const middle = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            root.toggleAttribute(
              "data-inverse",
              screens.indexOf(entry.target) % 2 === 1,
            );
            for (const a of links)
              if (a.hash === `#${entry.target.id}`)
                a.setAttribute("aria-current", "location");
              else a.removeAttribute("aria-current");
          }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const el of screens) middle.observe(el);

    // Invitation à défiler : tant que personne n'a défilé, la page descend un peu, toutes les 7 s.
    const main = document.querySelector("main")!;
    const nudge = () => {
      if (!reduced.matches && !document.hidden)
        root.setAttribute("data-nudge", "");
    };
    const endNudge = (event: AnimationEvent) => {
      if (event.target === main && event.animationName === "peek")
        root.removeAttribute("data-nudge");
    };
    const first = setTimeout(nudge, 2500);
    const every = setInterval(nudge, 7000);
    const stopNudging = () => {
      if (scrollY < 1) return;
      clearTimeout(first);
      clearInterval(every);
      removeEventListener("scroll", stopNudging);
    };
    main.addEventListener("animationend", endNudge);
    addEventListener("scroll", stopNudging, { passive: true });
    stopNudging();

    addEventListener("wheel", onWheel, { passive: false });
    addEventListener("click", onClick);
    // Un doigt posé sur l'écran reprend la main.
    addEventListener("touchstart", stopGlide, { passive: true });
    return () => {
      stopGlide();
      removeEventListener("click", onClick);
      removeEventListener("touchstart", stopGlide);
      clearTimeout(first);
      clearInterval(every);
      main.removeEventListener("animationend", endNudge);
      removeEventListener("scroll", stopNudging);
      root.removeAttribute("data-nudge");
      removeEventListener("wheel", onWheel);
      observer.disconnect();
      middle.disconnect();
      root.removeAttribute("data-inverse");
      for (const a of links) a.removeAttribute("aria-current");
    };
  }, []);
  return null;
}
