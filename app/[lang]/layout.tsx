import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EZ3ki33l",
  description: "Portfolio de développeur full-stack, futur pentester",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ lang: "fr" }, { lang: "en" }];
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  return (
    <html
      lang={lang}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-lvh flex flex-col">
        <header className="page-width flex flex-wrap items-center justify-between gap-4 py-4">
          <span className="font-bold">EZ3KI33L</span>
          <nav className="flex flex-wrap gap-4">
            <a href="#projets">projets</a>
            <a href="#sites">sites</a>
            <a href="#certifications">certifs</a>
            <a href="#a-propos">à propos</a>
            <a href="#contact">contact</a>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="page-width border-t border-foreground/20 py-6">
          Tous droits réservés - 2026 - 2027
        </footer>
      </body>
    </html>
  );
}
