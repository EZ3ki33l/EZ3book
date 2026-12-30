// Dictionnaire de référence : son type fixe les clés que `en.ts` doit avoir.
export const fr = {
  meta: {
    description:
      "Romain, alias EZ3ki33l. Je viens du support logiciel et je vise la sécurité offensive. Mes projets, et le serveur Debian que j'administre.",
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
    privacy: "Mentions légales et confidentialité",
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
      "Ce site est fait de pages statiques, sans base de données ni compte. Seul le formulaire de contact passe par un service à part, isolé du reste du serveur.",
    audits:
      "Vérifié le 27 décembre 2026 : A+ sur Mozilla Observatory, SSL Labs et securityheaders.com.",
    measuresTitle: "Mesures en place",
    measures: [
      {
        label: "Scripts injectés bloqués",
        text: "Chaque script de ce site est autorisé par son empreinte. Si quelqu'un en injecte un autre, le navigateur refuse de l'exécuter.",
      },
      {
        label: "Aucune ressource externe",
        text: "Le code, les polices et les images sont tous servis depuis ce site.",
      },
      {
        label: "Aucun suivi",
        text: "Je n'utilise ni cookie, ni traceur, ni mesure d'audience.",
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
      "Vous avez trouvé une faille ? La marche à suivre est dans la section sécurité.",
    securityLink: "la section sécurité",
  },
  privacy: {
    intro:
      "Ce site collecte le moins de données possible. Voici lesquelles, et qui en est responsable.",
    publisherTitle: "Éditeur",
    publisher:
      "Je m'appelle Romain Rousset, alias EZ3ki33l. J'édite ce site à titre non professionnel et je suis responsable des données décrites ici. J'ai communiqué mes éléments d'identification à l'hébergeur (article 1-1, II de la loi n°\u00a02004-575 du 21 juin 2004).",
    hostTitle: "Hébergeur",
    host: "OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 09\u00a072\u00a010\u00a010\u00a007.",
    cookiesTitle: "Cookies",
    cookies:
      "Aucun cookie ni traceur. Votre navigateur retient seulement que vous avez déjà vu l'animation d'accueil, jusqu'à ce que vous fermiez l'onglet.",
    messagesTitle: "Ce que vous envoyez par le formulaire",
    messages:
      "J'ai besoin de votre nom, de votre email et de votre message pour vous répondre, et je ne m'en sers pour rien d'autre (intérêt légitime). Le serveur du site ne les enregistre pas : ils m'arrivent par Discord, qui peut les traiter hors de l'Union européenne, notamment aux États-Unis, avec les garanties décrites dans sa politique de confidentialité. Je les supprime au plus tard 6 mois après notre dernier échange.",
    discordPolicy: "Politique de confidentialité de Discord",
    emailsTitle: "Vos emails",
    emails:
      "Si vous m'écrivez par email, votre message passe par OVH et arrive dans ma boîte Gmail. Google peut le traiter hors de l'Union européenne, avec les garanties décrites dans ses règles de confidentialité. Je le supprime dans le même délai de 6 mois.",
    logsTitle: "Journaux du serveur",
    logs: "À chaque visite, nginx note votre adresse IP, la date, la page demandée, celle d'où vous venez et votre navigateur. Il note aussi les erreurs. Je garde ces journaux 14 jours pour la sécurité du site (intérêt légitime), puis ils sont supprimés. Si vous m'envoyez un message, votre adresse IP reste aussi un temps en mémoire, sans être enregistrée, pour limiter les envois abusifs.",
    rightsTitle: "Vos droits",
    rights:
      "Écrivez-moi pour consulter vos données, les faire corriger ou effacer, limiter leur utilisation ou vous y opposer. Vous pouvez aussi adresser une réclamation à la CNIL.",
    complaint: "Adresser une réclamation à la CNIL",
    complaintUrl: "https://www.cnil.fr/fr/plaintes",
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
      { label: "Hébergement", value: "serveur dédié chez OVH" },
    ],
    empty: "Rien ici pour l'instant.",
    aboutIntro: [
      "Au support, j'ai appris à reproduire un problème, à en trouver la cause et à l'expliquer simplement. Aujourd'hui, je m'y prends de la même façon en sécurité offensive.",
      "Ce site me sert de terrain d'essai. J'administre moi-même le serveur et je documente mes choix techniques, y compris ceux qui n'ont pas fonctionné.",
    ],
    interestsTitle: "En pratique",
    interestsPause: "Mettre en pause",
    interestsPlay: "Reprendre",
    interests: [
      {
        name: "Linux",
        command: "systemctl list-timers vitrine-build",
        text: "Ce site tourne sur un serveur Debian que j'administre. Un timer systemd le reconstruit toutes les 15 minutes à partir de GitHub et de Discord.",
        link: "Voir l'unité systemd",
        href: "https://github.com/EZ3ki33l/EZ3book/tree/HEAD/infra/systemd",
      },
      {
        name: "Docker",
        command: "docker compose ps",
        text: "Nginx et le service de contact tournent dans des conteneurs en lecture seule, avec le minimum de droits Linux. J'ai limité leurs processus et la mémoire du service de contact, et épinglé les images par empreinte.",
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
        text: "Le site exige TLS 1.2 ou plus récent et redirige tout le trafic HTTP vers HTTPS. HSTS est activé pour deux ans.",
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
        text: "La CSP n'autorise que les scripts dont elle connaît l'empreinte, sans 'unsafe-inline'. Pour signaler une faille, il y a une clé PGP et un security.txt.",
        link: "Voir la section sécurité",
        href: "#securite",
      },
      {
        name: "PostgreSQL",
        command: "npx prisma migrate status",
        text: "C'est la base d'EZ3Learn. Prisma gère le schéma et les migrations, better-auth les comptes et les sessions.",
        link: "Voir le dépôt",
        href: "https://github.com/EZ3ki33l/EZ3Learn",
      },
      {
        name: "TypeScript",
        command: "tsc --noEmit",
        text: "J'ai écrit en TypeScript ce site (Next.js) et l'API d'EZ3Learn (NestJS), avec vérification de l'email et réinitialisation du mot de passe.",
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
      "GitHub n'a pas répondu à la dernière vérification. Cette liste est peut-être en retard.",
    repoName: "Dépôt",
    repoLanguage: "Langage",
    repoDetails: "Détails du dépôt",
    repoAll: "Tous les dépôts",
    previous: "Précédent",
    next: "Suivant",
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
