import type { Dictionary } from "./fr";

export const en: Dictionary = {
  meta: {
    description:
      "Support, Linux and cybersecurity: the portfolio of an aspiring pentester",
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
    sent: "Message sent, thank you.",
    errorBadRequest:
      "The message could not be sent: please check the fields and try again.",
    errorRateLimited:
      "Too many messages from your address. Please try again in an hour.",
    errorUnavailable:
      "The service is temporarily unavailable. Please try again later.",
  },
  security: {
    intro:
      "This site is static: no database, no accounts, no cookies. Here is what is in place and how to report a problem.",
    measuresTitle: "Measures in place",
    noThirdParty:
      "No third-party script, font, image or resource: everything is served from this domain.",
    csp: "Strict Content Security Policy (CSP): only this site's scripts run, and those written inside the page are allowed one by one by their hash; no inline style, connections limited to this domain.",
    noCookies: "No cookies, no trackers, no analytics.",
    form: "The contact form is size-limited, validated on the server and protected by a honeypot field and a rate limit.",
    reportTitle: "Report a vulnerability",
    report:
      "Write to me through the contact form with “security” at the start of your message, or encrypt your message with the PGP key below (1,000 characters at most before encryption). Official contact details are in the security.txt file.",
    pgpTitle: "PGP key",
    pgpFingerprint: "Fingerprint",
    pgpDownload: "Download the public key",
  },
  contactPage: {
    intro:
      "The form works without JavaScript. I do not publish an email address: your message reaches my private space directly.",
    otherWays: "Other ways",
    github: "GitHub profile",
  },
  privacy: {
    intro: "This site collects the bare minimum.",
    cookiesTitle: "Cookies",
    cookies:
      "No cookies are set and no trackers are used. The browser only remembers, for the lifetime of the tab, that the welcome animation has already been shown.",
    messagesTitle: "Form messages",
    messages:
      "The name, email and message you type are sent to Discord, which is the recipient of the messages. They are not written to any disk on the site's server. Discord keeps them under its own policy.",
    logsTitle: "Server logs",
    logs: "nginx access and error logs (IP address, date, requested page) are kept for 14 days, then deleted.",
  },
  footer: {
    rights: "All rights reserved - 2026 - 2027",
  },
  fallbackNotice: "Untranslated content",
  skipLink: "Skip to content",
  notFound: { title: "Page not found", back: "Back to home" },
  content: {
    displayName: "Romain, aka EZ3ki33l",
    tagline: "Support, Linux and cybersecurity",
    motto: "Understand how it works, then how it breaks.",
    seeProjects: "See my projects",
    contactMe: "Contact me",
    empty: "Nothing to show yet.",
    aboutIntro: [
      "Six years in software support taught me to troubleshoot calmly and explain problems clearly. Since then, I've turned to what really draws me: Linux, networking and security, with the goal of becoming a penetration tester.",
      "I live in Linux, run my own Debian server and host my projects on it, from TypeScript code to deployment. Here I document what I learn, my projects and my experience, failures included.",
    ],
    interestsTitle: "What keeps me busy",
    interests:
      "Linux · Docker · Nginx · HTTPS · networking · security · PostgreSQL · TypeScript · Git",
    activities: "Activities",
    repos: "Public GitHub repositories",
    reposStale: "This list may be several hours old.",
    stars: "stars",
    lastPush: "Last push",
    issuedBy: "Issued by",
    verify: "Verify the certification",
    source: "Source code",
    openSite: "Visit the site",
    noCapture: "No screenshot available",
    capture: "Screenshot of",
  },
};
