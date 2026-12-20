// Lancé avant le premier affichage : cache l'intro si cet onglet l'a déjà vue (clé écrite par components/Intro.tsx).
// Fichier externe et non script en ligne : la CSP interdit 'unsafe-inline'.
try {
  if (sessionStorage.getItem("intro-seen") !== null) {
    document.documentElement.classList.add("no-intro");
  }
} catch {
  // stockage bloqué : l'intro jouera
}
