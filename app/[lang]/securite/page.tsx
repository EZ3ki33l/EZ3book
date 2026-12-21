import { IDENTITY } from "@/content/identity";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/securite">) {
  const lang = await localeFrom(params);
  return pageMetadata("securite/", getDictionary(lang).pages.security);
}

export default async function SecurityPage({
  params,
}: PageProps<"/[lang]/securite">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const s = t.security;
  return (
    <div className="page-width py-12">
      <h1 className="text-2xl font-bold">{t.pages.security}</h1>
      <p className="mt-4 max-w-[80ch]">{s.intro}</p>
      <h2 className="mb-2 mt-12 text-xl font-bold">{s.measuresTitle}</h2>
      <ul className="max-w-[80ch] list-disc pl-6">
        <li>{s.noThirdParty}</li>
        <li>{s.csp}</li>
        <li>{s.noCookies}</li>
        <li>{s.form}</li>
      </ul>
      <h2 className="mb-2 mt-12 text-xl font-bold">{s.reportTitle}</h2>
      <p className="max-w-[80ch]">{s.report}</p>
      <h2 className="mb-2 mt-12 text-xl font-bold">{s.pgpTitle}</h2>
      <dl>
        <dt>{s.pgpFingerprint}</dt>
        <dd>
          <code>{IDENTITY.pgpFingerprint}</code>
        </dd>
      </dl>
      <p className="mt-2">
        <a href="/pgp-key.asc" download className="underline">
          {s.pgpDownload}
        </a>
      </p>
    </div>
  );
}
