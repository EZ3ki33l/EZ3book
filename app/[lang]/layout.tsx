import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import { getDictionary } from "../../lib/i18n/get-dictionary";
import { hasLocale, LOCALES } from "../../lib/i18n/locales";
import { Intro } from "@/components/Intro";
import { AsciiBlock } from "@/components/AsciiBlock";
import { SiteNav } from "@/components/SiteNav";
import { readAscii } from "@/lib/ascii";
import { LangSwitch } from "@/components/LangSwitch";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return {
    title: "EZ3ki33l",
    description: getDictionary(lang).meta.description,
  };
}

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  return (
    // Dark Reader et d'autres extensions ajoutent des attributs sur <html> avant l'hydratation.
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Synchrone voulu : il doit s'exécuter avant le premier affichage. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/intro-gate.js" />
      </head>
      <body className="min-h-lvh flex flex-col">
        <Intro>
          <AsciiBlock {...readAscii("ez3ki33l")} label="EZ3KI33L" />
        </Intro>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:p-2"
        >
          {t.skipLink}
        </a>
        <header className="page-width flex flex-wrap items-center justify-between gap-4 py-4">
          <AsciiBlock {...readAscii("ez3ki33l")} label="EZ3KI33L" />
          <SiteNav locale={lang} />
          <LangSwitch locale={lang} />
        </header>
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <footer className="page-width border-t border-foreground/20 py-6">
          {t.footer.rights}
        </footer>
      </body>
    </html>
  );
}
