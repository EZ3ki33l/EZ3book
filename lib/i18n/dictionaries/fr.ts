// Dictionnaire de référence : son type fixe les clés que `en.ts` doit avoir.
export const fr = {
  meta: {
    description:
      "Support, Linux et cybersécurité : le portfolio d'un futur pentester",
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
    sent: "Message envoyé, merci.",
    errorBadRequest:
      "Le message n'a pas pu être envoyé : vérifiez les champs et réessayez.",
    errorRateLimited:
      "Trop de messages envoyés depuis votre adresse. Réessayez dans une heure.",
    errorUnavailable:
      "Le service est momentanément indisponible. Réessayez plus tard.",
  },
  security: {
    intro:
      "Ce site est statique : aucune base de données, aucun compte, aucun cookie. Voici ce qui est mis en place et comment signaler un problème.",
    measuresTitle: "Mesures en place",
    noThirdParty:
      "Aucun script, police, image ni ressource tiers : tout est servi depuis ce domaine.",
    csp: "Politique de sécurité du contenu (CSP) stricte : seuls les scripts de ce site s'exécutent, ceux écrits dans la page étant autorisés un par un par leur empreinte ; aucun style en ligne, connexions limitées à ce domaine.",
    noCookies: "Aucun cookie, aucun traceur, aucune analyse d'audience.",
    form: "Le formulaire de contact est limité en taille, validé côté serveur et protégé par un champ piège et une limite de débit.",
    reportTitle: "Signaler une vulnérabilité",
    report:
      "Écrivez-moi par le formulaire de contact en indiquant « sécurité » en tête de message, ou chiffrez votre message avec la clé PGP ci-dessous (1 000 caractères au maximum avant chiffrement). Les coordonnées officielles sont dans le fichier security.txt.",
    pgpTitle: "Clé PGP",
    pgpFingerprint: "Empreinte",
    pgpDownload: "Télécharger la clé publique",
  },
  contactPage: {
    intro:
      "Le formulaire fonctionne sans JavaScript. Je ne publie pas d'adresse email : le message m'arrive directement sur mon espace privé.",
    otherWays: "Autres moyens",
    github: "Profil GitHub",
  },
  privacy: {
    intro: "Ce site collecte le strict minimum.",
    cookiesTitle: "Cookies",
    cookies:
      "Aucun cookie n'est déposé et aucun traceur n'est utilisé. Le navigateur garde seulement, le temps de l'onglet, le fait que l'animation d'accueil a déjà été vue.",
    messagesTitle: "Messages du formulaire",
    messages:
      "Le nom, l'email et le message que vous saisissez sont transmis à Discord, qui est le destinataire des messages. Ils ne sont écrits sur aucun disque du serveur du site. Discord les conserve selon sa propre politique.",
    logsTitle: "Journaux du serveur",
    logs: "Les journaux nginx, d'accès comme d'erreurs (adresse IP, date, page demandée), sont conservés 14 jours, puis supprimés.",
  },
  footer: {
    rights: "Tous droits réservés - 2026 - 2027",
  },
  fallbackNotice: "Contenu non traduit",
  skipLink: "Aller au contenu",
  notFound: { title: "Page introuvable", back: "Retour à l'accueil" },
  content: {
    displayName: "Romain alias EZ3ki33l",
    tagline: "Support, Linux et cybersécurité",
    motto: "Comprendre comment ça marche, puis comment ça casse.",
    seeProjects: "Voir mes projets",
    contactMe: "Me contacter",
    empty: "Rien à afficher pour le moment.",
    aboutIntro: [
      "Six ans de support logiciel m'ont appris à diagnostiquer un problème sans paniquer et à l'expliquer clairement. Depuis, je me suis tourné vers ce qui m'attire vraiment : Linux, les réseaux et la sécurité, avec l'objectif de devenir pentester.",
      "Je vis sous Linux, j'administre mon propre serveur Debian et j'y héberge mes projets, du code TypeScript jusqu'au déploiement. Ici, je documente ce que j'apprends, mes projets et mes expériences, les réussites comme les ratés.",
    ],
    interestsTitle: "Ce qui m'occupe",
    interests:
      "Linux · Docker · Nginx · HTTPS · réseaux · sécurité · PostgreSQL · TypeScript · Git",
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
