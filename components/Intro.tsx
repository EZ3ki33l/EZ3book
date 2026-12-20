"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

const KEY = "intro-seen";

// sessionStorage peut lever une exception si le navigateur bloque le stockage : l'intro rejouera alors.
function hasSeen() {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // stockage bloqué : rien à faire
  }
}

const subscribe = () => () => {};
// Une seule fois par onglet : les rechargements et changements de langue ne la rejouent pas.
const shouldPlay = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches && !hasSeen();

export function Intro({ children }: { children: ReactNode }) {
  // Snapshot serveur à true : l'intro est dans le HTML et recouvre la page dès le premier affichage.
  // Quand elle ne doit pas jouer, public/intro-gate.js la cache avant ce premier affichage.
  const allowed = useSyncExternalStore(subscribe, shouldPlay, () => true);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) markSeen();
  }, [done]);

  useEffect(() => {
    if (!allowed) return;
    // L'animation CSS démarre avant React : si React arrive après sa fin, onAnimationEnd n'aurait jamais lieu.
    const id = setTimeout(() => setDone(true), 1200);
    return () => clearTimeout(id);
  }, [allowed]);

  useEffect(() => {
    const skip = () => setDone(true);
    window.addEventListener("keydown", skip);
    return () => window.removeEventListener("keydown", skip);
  }, []);

  if (!allowed || done) return null;
  return (
    <div
      role="presentation"
      aria-hidden="true"
      className="intro"
      onClick={() => setDone(true)}
    >
      {children}
    </div>
  );
}
