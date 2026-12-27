// Dictionnaire de référence : son type fixe les clés que `en.ts` doit avoir.
export const fr = {
  meta: {
    description:
      "Romain, alias EZ3ki33l : du support logiciel à la sécurité offensive. Projets, serveur Debian auto-hébergé et choix techniques documentés.",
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
    logCheck: "vérification des champs",
    logSend: "envoi au serveur",
    logReply: "réponse du serveur",
    charsOf: "caractères sur",
    sent: "Message envoyé. Merci, je vous réponds dès que possible.",
    errorBadRequest:
      "Le message n'est pas parti. Vérifiez que chaque champ est rempli (10 caractères au moins pour le message), puis réessayez.",
    errorRateLimited:
      "Trop de messages en peu de temps. Réessayez dans une heure.",
    errorUnavailable:
      "Le formulaire ne fonctionne pas pour le moment. Réessayez un peu plus tard.",
  },
  security: {
    intro:
      "Ce site est entièrement statique : ni base de données, ni compte, ni cookie. Seul le formulaire de contact passe par un service dédié, isolé du reste du serveur.",
    audits:
      "Vérifié le 27 décembre 2026 : A+ sur Mozilla Observatory, SSL Labs et securityheaders.com.",
    measuresTitle: "Mesures en place",
    measures: [
      {
        label: "Scripts injectés bloqués",
        text: "Le navigateur n'exécute que les scripts de ce site, chacun autorisé par son empreinte. Un script injecté dans une page ne s'exécuterait pas.",
      },
      {
        label: "Aucune ressource externe",
        text: "Aucune page ne fait appel à un autre site, ni pour le code, ni pour les polices, ni pour les images.",
      },
      {
        label: "Aucun suivi",
        text: "Pas de cookie, pas de traceur, pas de mesure d'audience.",
      },
      {
        label: "Formulaire protégé",
        text: "Le serveur vérifie chaque message, refuse ceux qui sont trop longs, écarte les envois automatisés et limite le nombre d'envois.",
      },
    ],
    reportTitle: "Signaler une faille",
    reportSteps: [
      "Écrivez-moi avec le formulaire de contact, en commençant le message par « Sécurité ».",
      "Si c'est sensible, chiffrez d'abord votre texte avec ma clé PGP, puis collez le résultat dans le message. Gardez le texte d'origine sous 1 000 caractères.",
    ],
    reportContactLink: "le formulaire de contact",
    securityTxt: "Les mêmes informations se trouvent dans",
    pgpTitle: "Ma clé PGP",
    pgpFingerprint: "Empreinte",
    pgpDownload: "Télécharger la clé publique (.asc)",
  },
  contactPage: {
    otherWays: "Autres moyens",
    github: "Mon profil GitHub",
    securityHint:
      "Pour signaler une vulnérabilité, la démarche est décrite dans la section sécurité.",
    securityLink: "la section sécurité",
  },
  privacy: {
    intro:
      "Ce site collecte le moins de données possible. Voici exactement lesquelles.",
    cookiesTitle: "Cookies",
    cookies:
      "Aucun cookie, aucun traceur. Le navigateur retient seulement, jusqu'à la fermeture de l'onglet, que l'animation d'accueil a déjà été vue.",
    messagesTitle: "Ce que vous envoyez par le formulaire",
    messages:
      "Votre nom, votre email et votre message m'arrivent par Discord. Le serveur du site ne les enregistre pas ; Discord les conserve selon ses propres règles.",
    logsTitle: "Journaux du serveur",
    logs: "Comme tout serveur web, nginx note chaque visite (adresse IP, date, page demandée) et chaque erreur. Ces journaux sont supprimés au bout de 14 jours.",
  },
  footer: {
    rights: "© 2026 EZ3ki33l",
  },
  fallbackNotice: "Texte disponible en anglais seulement.",
  skipLink: "Aller au contenu",
  notFound: { title: "Cette page n'existe pas", back: "Retour à l'accueil" },
  content: {
    displayName: "Romain alias EZ3ki33l",
    tagline: "Support, Linux et cybersécurité",
    motto: "Comprendre comment ça marche, puis comment ça casse.",
    seeProjects: "Voir mes projets",
    contactMe: "Me contacter",
    robotBreak: "casser le robot",
    robotFix: "réparer le robot",
    // Fiche neofetch d'À propos : les faits, que le texte ne répète pas (5 lignes, voir .neofetch dans
    // globals.css).
    neofetch: [
      { label: "OS", value: "Debian" },
      { label: "Parcours", value: "support logiciel, 6 ans" },
      { label: "Objectif", value: "pentester" },
      { label: "Stack", value: "TypeScript, Docker, Nginx" },
      { label: "Hébergement", value: "serveur personnel" },
    ],
    empty: "Rien ici pour l'instant.",
    aboutIntro: [
      "Le support m'a appris une méthode : reproduire le problème, en isoler la cause, l'expliquer simplement. J'applique aujourd'hui la même démarche à la sécurité offensive.",
      "Ce site en est le terrain d'essai : je l'héberge, l'administre et en documente les choix, y compris ceux qui n'ont pas fonctionné.",
    ],
    interestsTitle: "En pratique",
    interestsPause: "Mettre en pause",
    interestsPlay: "Reprendre",
    interests: [
      {
        name: "Linux",
        command: "systemctl list-timers vitrine-build",
        text: "J'administre le serveur Debian qui héberge ce site. Un timer systemd le reconstruit toutes les 15 minutes à partir de GitHub et de Discord.",
        link: "Voir l'unité systemd",
        href: "https://github.com/EZ3ki33l/EZ3book/tree/HEAD/infra/systemd",
      },
      {
        name: "Docker",
        command: "docker compose ps",
        text: "Nginx et le service de contact tournent dans des conteneurs en lecture seule : capacités Linux retirées, mémoire et processus limités, images épinglées par empreinte.",
        link: "Voir compose.yaml",
        href: "https://github.com/EZ3ki33l/EZ3book/blob/HEAD/infra/compose.yaml",
      },
      {
        name: "Nginx",
        command: "nginx -T | grep limit_req",
        text: "Nginx sert le site et protège le formulaire : 5 envois par minute et par adresse, 8 Ko au plus. Au-delà, il répond 429 ou 413.",
        link: "Voir la configuration",
        href: "https://github.com/EZ3ki33l/EZ3book/blob/HEAD/infra/nginx/vitrine.conf",
      },
      {
        name: "HTTPS",
        command: "curl -sI https://ez3ki33l.ovh",
        text: "TLS 1.2 au minimum, HSTS sur deux ans, et tout le trafic HTTP redirigé vers HTTPS.",
        link: "Voir les mesures en place",
        href: "#securite",
      },
      {
        name: "Réseaux",
        command: "docker network ls",
        text: "Trois réseaux Docker séparés : le service de contact est sur un réseau interne, sans port ouvert. Seul nginx peut le joindre.",
        link: "Voir compose.yaml",
        href: "https://github.com/EZ3ki33l/EZ3book/blob/HEAD/infra/compose.yaml",
      },
      {
        name: "Sécurité",
        command: "cat /.well-known/security.txt",
        text: "Une CSP stricte, sans 'unsafe-inline' : chaque script est autorisé par son empreinte. Une clé PGP et un security.txt pour signaler une faille.",
        link: "Voir la section sécurité",
        href: "#securite",
      },
      {
        name: "PostgreSQL",
        command: "npx prisma migrate status",
        text: "La base d'EZ3Learn : schéma et migrations Prisma, comptes et sessions gérés par better-auth.",
        link: "Voir le dépôt",
        href: "https://github.com/EZ3ki33l/EZ3Learn",
      },
      {
        name: "TypeScript",
        command: "tsc --noEmit",
        text: "Ce site, en Next.js, et l'API NestJS d'EZ3Learn, avec vérification de l'e-mail et réinitialisation du mot de passe.",
        link: "Voir le code de ce site",
        href: "https://github.com/EZ3ki33l/EZ3book",
      },
      {
        name: "Git",
        command: "git log --oneline",
        text: "La plupart de mes projets sont publics sur GitHub. Chaque pull request passe par la CI : tests, CodeQL et audit des dépendances.",
        link: "Voir mon GitHub",
        href: "https://github.com/EZ3ki33l",
      },
    ],
    activities: "Activités",
    repos: "Mes dépôts publics sur GitHub",
    reposStale:
      "GitHub n'a pas répondu lors de la dernière mise à jour : cette liste n'est peut-être plus à jour.",
    repoName: "Dépôt",
    repoLanguage: "Langage",
    repoDetails: "Détails du dépôt",
    repoAll: "Tous les dépôts",
    repoLanguages: "Langages",
    repoCommits: "Derniers commits",
    repoLicense: "Licence",
    repoLicenseOther: "Voir le fichier LICENSE",
    repoCreated: "Créé le",
    repoForks: "Forks",
    repoIssues: "Tickets ouverts",
    repoGithub: "Voir sur GitHub",
    stars: "Étoiles",
    lastPush: "Mis à jour",
    issuedBy: "Délivré par",
    verify: "Vérifier la certification",
    source: "Code source",
    openSite: "Voir le site",
    noCapture: "Pas de capture d'écran",
    capture: "Capture d'écran de",
  },
  terminal: {
    open: "terminal",
    label: "Terminal du site",
    input: "Commande",
    welcome:
      "Tapez help pour la liste des commandes, Échap pour fermer. La touche T ouvre ce terminal ; raccourci off la désactive.",
    help: [
      "help           les commandes",
      "whoami         qui je suis",
      "ls             les sections de la page",
      "cd projets     aller à une section (ou juste : projets)",
      "clear          effacer l'écran",
      "exit           fermer le terminal",
      "raccourci off  couper la touche T (on : la remettre)",
    ],
    notFound: "{cmd} : commande introuvable. Tapez help.",
    noSection: "cd : {name} : section introuvable. Tapez ls.",
    sudo: "Permission refusée. Bien essayé.",
    shortcutOff: "Touche T coupée jusqu'au rechargement de la page.",
    shortcutOn: "Touche T remise.",
    shortcutUsage: "raccourci off ou raccourci on",
    // Nom d'une section dans cette langue, par identifiant.
    sections: {
      accueil: "accueil",
      interets: "interets",
      "a-propos": "a-propos",
      projets: "projets",
      sites: "sites",
      certifications: "certifications",
      securite: "securite",
      contact: "contact",
    },
  },
};

export type Dictionary = typeof fr;
