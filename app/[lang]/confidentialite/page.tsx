import { ExternalLink } from "@/components/ExternalLink";
import { IDENTITY } from "@/content/identity";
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
  const email = (
    <a href={`mailto:${IDENTITY.email}`} className="underline">
      {IDENTITY.email}
    </a>
  );
  const sections = [
    { title: p.publisherTitle, text: p.publisher, links: email },
    { title: p.hostTitle, text: p.host },
    { title: p.cookiesTitle, text: p.cookies },
    {
      title: p.messagesTitle,
      text: p.messages,
      links: (
        <ExternalLink href="https://discord.com/privacy">
          {p.discordPolicy}
        </ExternalLink>
      ),
    },
    { title: p.emailsTitle, text: p.emails },
    { title: p.logsTitle, text: p.logs },
    {
      title: p.rightsTitle,
      text: p.rights,
      links: (
        <>
          {email}
          <ExternalLink href={p.complaintUrl}>{p.complaint}</ExternalLink>
        </>
      ),
    },
  ];
  return (
    <div className="page-width py-12">
      <h1 className="text-3xl font-bold">
        <span aria-hidden="true" className="text-accent">
          ~/
        </span>
        {t.pages.privacy}
      </h1>
      <p className="mt-4 max-w-[80ch]">{p.intro}</p>
      {sections.map(({ title, text, links }) => (
        <section key={title}>
          <h2 className="mb-2 mt-12 text-xl font-bold">{title}</h2>
          <p className="max-w-[80ch]">{text}</p>
          {links && <p className="mt-2 flex flex-wrap gap-x-6">{links}</p>}
        </section>
      ))}
    </div>
  );
}
