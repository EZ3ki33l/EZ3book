"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = (onChange: () => void) => {
  addEventListener("scroll", onChange, { passive: true });
  return () => removeEventListener("scroll", onChange);
};

// En-tête fixe, réduit dès qu'on quitte le haut de la page (styles : .site-header).
export function SiteHeader({ children }: { children: ReactNode }) {
  const compact = useSyncExternalStore(
    subscribe,
    () => scrollY > 8,
    () => false,
  );
  return (
    <header className="site-header" data-compact={compact || undefined}>
      <div className="page-width flex h-full flex-wrap content-center items-center justify-between gap-x-4 gap-y-1">
        {children}
      </div>
    </header>
  );
}
