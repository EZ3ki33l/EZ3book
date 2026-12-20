// Origine publique : SITE_ORIGIN à la construction, valeur factice sinon (domaine non choisi, tâche 18).
export const SITE_ORIGIN = process.env.SITE_ORIGIN ?? "https://vitrine.example";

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
