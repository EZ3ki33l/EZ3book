// Lancé avant le premier affichage de `/` : envoie vers la langue du navigateur sans montrer la page de secours.
// Même règle que nginx : seule la première langue compte, `en*` donne l'anglais, tout le reste le français.
// shortcut: ignore les langues suivantes et les poids q, à revoir si besoin.
// Fichier externe et non script en ligne : la CSP interdit 'unsafe-inline'.
location.replace(
  navigator.languages[0]?.toLowerCase().startsWith("en") ? "/en/" : "/fr/",
);
