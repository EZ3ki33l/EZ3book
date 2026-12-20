// Origine publique : SITE_ORIGIN à la construction, domaine de production par défaut.
export const SITE_ORIGIN = process.env.SITE_ORIGIN ?? "https://ez3ki33l.ovh";

// Chemins de toutes les pages, sans la langue ("" pour l'accueil).
export const PAGE_PATHS = [
  "",
  "projets/",
  "sites/",
  "certifications/",
  "a-propos/",
  "securite/",
  "contact/",
  "confidentialite/",
] as const;
