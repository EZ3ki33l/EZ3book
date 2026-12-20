import "../globals.css";

// Second layout racine, indépendant de app/[lang] : il ne sert qu'à la page "/".
export default function RootRedirectLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
