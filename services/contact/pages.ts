// Pages de réponse du formulaire sans JavaScript : HTML statique bilingue, aucun contenu du visiteur.
type Code = "ok" | "bad_request" | "rate_limited" | "unavailable";

const TEXTS: Record<Code, { fr: string; en: string }> = {
  ok: {
    fr: "Message envoyé. Merci, je vous réponds dès que possible.",
    en: "Message sent. Thanks, I'll get back to you soon.",
  },
  bad_request: {
    fr: "Le message n'est pas parti. Vérifiez que chaque champ est rempli (10 caractères au moins pour le message), puis réessayez.",
    en: "Your message didn't go through. Check that every field is filled in (at least 10 characters for the message), then try again.",
  },
  rate_limited: {
    fr: "Trop de messages en peu de temps. Réessayez dans une heure.",
    en: "Too many messages in a short time. Try again in an hour.",
  },
  unavailable: {
    fr: "Le formulaire ne fonctionne pas pour le moment. Réessayez un peu plus tard.",
    en: "The form isn't working right now. Try again a little later.",
  },
};

export function renderPage(code: Code): string {
  // eslint-disable-next-line security/detect-object-injection -- `code` est une union fermée, jamais une entrée
  const t = TEXTS[code];
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Contact</title>
</head>
<body>
<main>
<p>${t.fr}</p>
<p lang="en">${t.en}</p>
<p><a href="/fr/#contact">Retour au site</a> · <a href="/en/#contact" hreflang="en" lang="en">Back to the site</a></p>
</main>
</body>
</html>
`;
}
