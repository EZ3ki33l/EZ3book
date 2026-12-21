import { ContactForm } from "@/components/ContactForm";
import { ExternalLink } from "@/components/ExternalLink";
import { Localized } from "@/components/Localized";
import { IDENTITY } from "@/content/identity";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/contact">) {
  const lang = await localeFrom(params);
  return pageMetadata("contact/", getDictionary(lang).pages.contact);
}

export default async function ContactPage({
  params,
}: PageProps<"/[lang]/contact">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  return (
    <div className="page-width py-12">
      <h1 className="text-2xl font-bold">{t.pages.contact}</h1>
      <p className="mt-4 max-w-[80ch]">{t.contactPage.intro}</p>
      <Localized text={IDENTITY.contactNote} locale={lang} />
      <div className="mt-8">
        <ContactForm locale={lang} />
      </div>
      <h2 className="mb-2 mt-12 text-xl font-bold">
        {t.contactPage.otherWays}
      </h2>
      <p>
        <ExternalLink href={`https://github.com/${IDENTITY.handle}`}>
          {t.contactPage.github}
        </ExternalLink>
      </p>
    </div>
  );
}
