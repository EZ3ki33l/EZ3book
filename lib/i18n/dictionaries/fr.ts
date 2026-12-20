// Dictionnaire de référence : son type fixe les clés que `en.ts` doit avoir.
export const fr = {
  meta: {
    description: "Portfolio de développeur full-stack, futur pentester",
  },
  nav: {
    label: "Navigation principale",
    projects: "projets",
    sites: "sites",
    certifications: "certifs",
    about: "à propos",
    contact: "contact",
  },
  pages: {
    home: "Accueil",
    projects: "Projets",
    sites: "Sites en ligne",
    certifications: "Certifications",
    about: "À propos",
    security: "Sécurité du site",
    contact: "Contact",
    privacy: "Confidentialité",
  },
  form: {
    name: "Nom",
    email: "Email",
    message: "Message",
    send: "Envoyer",
  },
  footer: {
    rights: "Tous droits réservés - 2026 - 2027",
  },
  fallbackNotice: "Contenu non traduit",
  skipLink: "Aller au contenu",
  notFound: { title: "Page introuvable", back: "Retour à l'accueil" },
  content: {
    tagline: "Développeur full-stack TypeScript, futur pentester.",
    seeProjects: "Voir mes projets",
    contactMe: "Me contacter",
    empty: "Rien à afficher pour le moment.",
    aboutIntro: "TODO-CONTENU : présentation à écrire.",
    activities: "Activités",
    repos: "Dépôts GitHub publics",
    reposStale: "Cette liste peut dater de plusieurs heures.",
    stars: "étoiles",
    lastPush: "Dernier push",
    issuedBy: "Délivré par",
    verify: "Vérifier la certification",
    source: "Code source",
    openSite: "Voir le site",
    noCapture: "Pas de capture disponible",
    capture: "Capture d'écran de",
  },
};

export type Dictionary = typeof fr;
