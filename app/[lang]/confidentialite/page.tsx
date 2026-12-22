import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/confidentialite">) {
  const lang = await localeFrom(params);
  return pageMetadata("confidentialite/", getDictionary(lang).pages.privacy);
}

export default async function PrivacyPage({
  params,
}: PageProps<"/[lang]/confidentialite">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const p = t.privacy;
  return (
    <div className="page-width py-12">
      <h1 className="text-3xl font-bold">
        <span aria-hidden="true" className="text-accent">
          ~/
        </span>
        {t.pages.privacy}
      </h1>
      <p className="mt-4 max-w-[80ch]">{p.intro}</p>
      {[
        [p.cookiesTitle, p.cookies],
        [p.messagesTitle, p.messages],
        [p.logsTitle, p.logs],
      ].map(([title, body]) => (
        <section key={title}>
          <h2 className="mb-2 mt-12 text-xl font-bold">{title}</h2>
          <p className="max-w-[80ch]">{body}</p>
        </section>
      ))}
    </div>
  );
}
