import Link from "next/link";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export const generateMetadata = () => pageMetadata("");

export default async function Home({ params }: PageProps<"/[lang]">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const button =
    "border border-foreground px-4 py-2 hover:bg-foreground hover:text-background";
  return (
    <section className="page-width py-24">
      <h1 className="text-4xl font-bold md:text-6xl">EZ3ki33l</h1>
      <p className="mt-4 max-w-[60ch] text-lg">{t.content.tagline}</p>
      <p className="mt-8 flex flex-wrap gap-4">
        <Link href={`/${lang}/projets/`} className={button}>
          {t.content.seeProjects}
        </Link>
        <Link href={`/${lang}/contact/`} className={button}>
          {t.content.contactMe}
        </Link>
      </p>
    </section>
  );
}
