import type { Dictionary } from "./fr";

export const en: Dictionary = {
  meta: {
    description:
      "Romain, aka EZ3ki33l: from software support to cybersecurity. My projects, my Debian server and my path to pentesting.",
  },
  nav: {
    label: "Main navigation",
    projects: "projects",
    sites: "sites",
    certifications: "certs",
    about: "about",
    contact: "contact",
  },
  pages: {
    home: "Home",
    projects: "Projects",
    sites: "Live sites",
    certifications: "Certifications",
    about: "About",
    security: "Site security",
    contact: "Contact",
    privacy: "Privacy",
  },
  form: {
    name: "Name",
    email: "Email",
    message: "Message",
    send: "Send",
    logCheck: "checking the fields",
    logSend: "sending to the server",
    logReply: "server reply",
    charsOf: "characters out of",
    sent: "Message sent. Thanks, I'll get back to you soon.",
    errorBadRequest:
      "Your message didn't go through. Check that every field is filled in (at least 10 characters for the message), then try again.",
    errorRateLimited:
      "Too many messages in a short time. Try again in an hour.",
    errorUnavailable:
      "The form isn't working right now. Try again a little later.",
  },
  security: {
    intro:
      "This site is just a set of fixed pages: no database, no accounts, no cookies. Only the contact form goes through a small program on the server, kept apart from the rest.",
    measuresTitle: "Measures in place",
    measures: [
      {
        label: "Injected code is blocked",
        text: "The browser only runs code written for this site. If someone managed to slip a script into a page, it would be blocked.",
      },
      {
        label: "Everything is hosted here",
        text: "No page calls on another site, whether for code, fonts or images.",
      },
      {
        label: "No tracking",
        text: "No cookies, no trackers, no analytics.",
      },
      {
        label: "Protected form",
        text: "The server checks every message, turns down overly long ones, spots bots and limits how many can be sent.",
      },
    ],
    reportTitle: "Report a vulnerability",
    reportSteps: [
      "Write to me with the contact form, starting your message with “Security”.",
      "If it's sensitive, first encrypt your text with my PGP key, then paste the result into the message. Keep the original text under 1,000 characters.",
    ],
    reportContactLink: "the contact form",
    securityTxt: "The same details are in",
    pgpTitle: "My PGP key",
    pgpFingerprint: "Fingerprint",
    pgpDownload: "Download the public key (.asc)",
  },
  contactPage: {
    otherWays: "Elsewhere",
    github: "My GitHub profile",
    securityHint:
      "Found a vulnerability? Everything is explained in the security section.",
    securityLink: "the security section",
  },
  privacy: {
    intro:
      "This site collects as little data as possible. Here is exactly what.",
    cookiesTitle: "Cookies",
    cookies:
      "No cookies, no trackers. The browser only remembers, until you close the tab, that the welcome animation has already played.",
    messagesTitle: "What you send through the form",
    messages:
      "Your name, email and message reach me through Discord. The site's server doesn't store them; Discord keeps them under its own rules.",
    logsTitle: "Server logs",
    logs: "Like any web server, nginx records each visit (IP address, date, requested page) and each error. These logs are deleted after 14 days.",
  },
  footer: {
    rights: "© 2026 EZ3ki33l",
  },
  fallbackNotice: "Only available in French.",
  skipLink: "Skip to content",
  notFound: { title: "This page doesn't exist", back: "Back to home" },
  content: {
    displayName: "Romain, aka EZ3ki33l",
    tagline: "Support, Linux and cybersecurity",
    motto: "Understand how it works, then how it breaks.",
    seeProjects: "See my projects",
    contactMe: "Contact me",
    empty: "Nothing here yet.",
    aboutIntro: [
      "Six years in software support taught me to troubleshoot calmly and explain problems clearly. Since then, I've turned to what really draws me: Linux, networking and security, with the goal of becoming a penetration tester.",
      "I live in Linux, run my own Debian server and host my projects on it, from TypeScript code to deployment. Here I document what I learn, my projects and my experience, failures included.",
    ],
    interestsTitle: "What keeps me busy",
    interestsPause: "Pause",
    interestsPlay: "Resume",
    interests: [
      {
        name: "Linux",
        command: "systemctl list-timers vitrine-build",
        text: "I run the Debian server that hosts this site. A systemd timer rebuilds it every 15 minutes from GitHub and Discord.",
        link: "See the systemd unit",
        href: "https://github.com/EZ3ki33l/vitrine/tree/HEAD/infra/systemd",
      },
      {
        name: "Docker",
        command: "docker compose ps",
        text: "Nginx and the contact service run in read-only containers: Linux capabilities dropped, memory and processes limited, images pinned by digest.",
        link: "See compose.yaml",
        href: "https://github.com/EZ3ki33l/vitrine/blob/HEAD/infra/compose.yaml",
      },
      {
        name: "Nginx",
        command: "nginx -T | grep limit_req",
        text: "Nginx serves the site and guards the form: 5 submissions per minute per address, 8 KB at most. Beyond that, it answers 429 or 413.",
        link: "See the configuration",
        href: "https://github.com/EZ3ki33l/vitrine/blob/HEAD/infra/nginx/vitrine.conf",
      },
      {
        name: "HTTPS",
        command: "curl -sI https://ez3ki33l.ovh",
        text: "TLS 1.2 at least, two-year HSTS, and all HTTP traffic redirected to HTTPS.",
        link: "See the measures in place",
        href: "#securite",
      },
      {
        name: "Networking",
        command: "docker network ls",
        text: "Three separate Docker networks: the contact service sits on an internal network with no open port. Only nginx can reach it.",
        link: "See compose.yaml",
        href: "https://github.com/EZ3ki33l/vitrine/blob/HEAD/infra/compose.yaml",
      },
      {
        name: "Security",
        command: "cat /.well-known/security.txt",
        text: "A strict CSP without 'unsafe-inline': each script is allowed by its hash. A PGP key and a security.txt to report a flaw.",
        link: "See the security section",
        href: "#securite",
      },
      {
        name: "PostgreSQL",
        command: "npx prisma migrate status",
        text: "The database behind bibliothequeNestJs: Prisma schema and migrations, accounts and sessions handled by better-auth.",
        link: "See the repository",
        href: "https://github.com/EZ3ki33l/bibliothequeNestJs",
      },
      {
        name: "TypeScript",
        command: "tsc --noEmit",
        text: "This site, built with Next.js, and the NestJS API of bibliothequeNestJs, with email verification and password reset.",
        link: "See this site's code",
        href: "https://github.com/EZ3ki33l/vitrine",
      },
      {
        name: "Git",
        command: "git log --oneline",
        text: "All my projects are public on GitHub. Every pull request goes through CI: tests, CodeQL and a dependency audit.",
        link: "See my GitHub",
        href: "https://github.com/EZ3ki33l",
      },
    ],
    activities: "Activities",
    repos: "My public repositories on GitHub",
    reposStale:
      "GitHub didn't answer during the last update: this list may be out of date.",
    repoName: "Repository",
    repoLanguage: "Language",
    repoDetails: "Repository details",
    repoAll: "All repositories",
    repoLanguages: "Languages",
    repoCommits: "Latest commits",
    repoLicense: "License",
    repoCreated: "Created",
    repoForks: "Forks",
    repoIssues: "Open issues",
    repoGithub: "View on GitHub",
    stars: "Stars",
    lastPush: "Updated",
    issuedBy: "Issued by",
    verify: "Verify the certification",
    source: "Source code",
    openSite: "Visit the site",
    noCapture: "No screenshot",
    capture: "Screenshot of",
  },
};
