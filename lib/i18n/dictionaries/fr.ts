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
};

export type Dictionary = typeof fr;
