// Hôtes autorisés pour les liens de vérification des certifications (provisoire, à fixer avec un vrai lien).
export const ALLOWED_VERIFICATION_HOSTS = [
  "www.credly.com",
  "coursera.org",
  "www.coursera.org",
] as const;

// Liste blanche des dépôts GitHub mis en avant, au format "proprietaire/depot". Vide au départ.
export const FEATURED_REPOS: string[] = [];
