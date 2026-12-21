// Pages de réponse du formulaire sans JavaScript : HTML statique bilingue, aucun contenu du visiteur.
type Code = "ok" | "bad_request" | "rate_limited" | "unavailable";

const TEXTS: Record<Code, { fr: string; en: string }> = {
  ok: {
    fr: "Message envoyé, merci.",
    en: "Message sent, thank you.",
  },
  bad_request: {
    fr: "Le message n'a pas pu être envoyé : vérifiez les champs et réessayez.",
    en: "The message could not be sent: please check the fields and try again.",
  },
  rate_limited: {
    fr: "Trop de messages envoyés depuis votre adresse. Réessayez dans une heure.",
    en: "Too many messages from your address. Please try again in an hour.",
  },
  unavailable: {
    fr: "Le service est momentanément indisponible. Réessayez plus tard.",
    en: "The service is temporarily unavailable. Please try again later.",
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
<p><a href="/fr/contact/">Retour</a> · <a href="/en/contact/" hreflang="en" lang="en">Back</a></p>
</main>
</body>
</html>
`;
}
