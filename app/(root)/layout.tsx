import "../globals.css";

// Second layout racine, indépendant de app/[lang] : il ne sert qu'à la page "/".
export default function RootRedirectLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <head>
        {/* Synchrone voulu : il doit s'exécuter avant le premier affichage. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/lang-redirect.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
