import type { Metadata } from "next";
import { SITE_ORIGIN } from "../site";
import { LOCALES } from "./locales";

// `path` : "" pour l'accueil, sinon "projets/" (avec le slash final).
export function pageMetadata(path: string, title?: string): Metadata {
  return {
    // Absolu : Lighthouse et les moteurs exigent des URL complètes pour hreflang.
    metadataBase: new URL(SITE_ORIGIN),
    title: title ? `${title} · EZ3ki33l` : "EZ3ki33l",
    alternates: {
      languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}/${path}`])),
    },
  };
}
