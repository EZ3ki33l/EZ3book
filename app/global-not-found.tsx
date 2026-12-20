import "./globals.css";
import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Link from "next/link";
import { AsciiBlock } from "../components/AsciiBlock";
import { readAscii } from "../lib/ascii";
import { fr } from "../lib/i18n/dictionaries/fr";
import { en } from "../lib/i18n/dictionaries/en";

const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = { title: "404" };

// Langue inconnue ici : la page affiche les deux.
export default function GlobalNotFound() {
  return (
    <html lang="fr" className={`${mono.variable} antialiased`}>
      <body>
        <main className="page-width py-24">
          <AsciiBlock {...readAscii("404")} label="404" />
          <h1 className="mt-6 text-2xl font-bold">
            {fr.notFound.title} <span lang="en">/ {en.notFound.title}</span>
          </h1>
          <p className="mt-4 flex gap-4">
            <Link href="/fr/" lang="fr">
              {fr.notFound.back}
            </Link>
            <Link href="/en/" lang="en">
              {en.notFound.back}
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
