// Hôtes autorisés pour les liens de vérification des certifications (provisoire, à fixer avec un vrai lien).
export const ALLOWED_VERIFICATION_HOSTS = [
  "www.credly.com",
  "coursera.org",
  "www.coursera.org",
] as const;

// Dépôts GitHub placés en tête de la liste de la rubrique Projets, dans cet ordre, au format "proprietaire/depot".
export const FEATURED_REPOS: string[] = [
  "EZ3ki33l/EZ3book",
  "EZ3ki33l/EZ3Learn",
  "EZ3ki33l/SudoCoCo",
];

// Outils cités dans `security.audits` (dictionnaires) : leur nom y devient un lien vers le résultat.
export const AUDIT_LINKS = new Map([
  [
    "Mozilla Observatory",
    "https://developer.mozilla.org/en-US/observatory/analyze?host=ez3ki33l.ovh",
  ],
  [
    "SSL Labs",
    "https://www.ssllabs.com/ssltest/analyze.html?d=ez3ki33l.ovh&hideResults=on",
  ],
  [
    "securityheaders.com",
    "https://securityheaders.com/?q=https%3A%2F%2Fez3ki33l.ovh%2Ffr%2F&hide=on&followRedirects=on",
  ],
]);
