// Origine publique : SITE_ORIGIN à la construction, domaine de production par défaut.
export const SITE_ORIGIN = process.env.SITE_ORIGIN ?? "https://ez3ki33l.ovh";

// Chemins de toutes les pages, sans la langue ("" pour l'accueil). Les rubriques sont des sections de
// l'accueil ; leurs anciennes pages (/fr/projets/...) sont redirigées par nginx (redirects.conf).
export const PAGE_PATHS = ["", "confidentialite/"] as const;
