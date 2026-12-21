import type { Metadata } from "next";
import Link from "next/link";
import { LanguageRedirect } from "@/components/LanguageRedirect";

export const metadata: Metadata = {
  title: "EZ3ki33l",
  robots: { index: false },
};

// En production nginx redirige `/` avant d'arriver ici (tâche 12) ; cette page sert en local et de secours.
// Sans JavaScript, les deux liens suffisent.
export default function RootPage() {
  return (
    <main className="page-width py-24">
      <h1 className="text-2xl font-bold">EZ3ki33l</h1>
      <p className="mt-6 flex gap-6">
        <Link href="/fr/" lang="fr">
          Français
        </Link>
        <Link href="/en/" lang="en">
          English
        </Link>
      </p>
      <LanguageRedirect />
    </main>
  );
}
