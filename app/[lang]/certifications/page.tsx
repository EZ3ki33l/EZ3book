import { CertificationCard } from "@/components/CertificationCard";
import { loadSiteContent } from "@/lib/content/load";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { pageMetadata } from "@/lib/i18n/metadata";
import { localeFrom } from "@/lib/i18n/params";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/certifications">) {
  const lang = await localeFrom(params);
  return pageMetadata(
    "certifications/",
    getDictionary(lang).pages.certifications,
  );
}

export default async function CertificationsPage({
  params,
}: PageProps<"/[lang]/certifications">) {
  const lang = await localeFrom(params);
  const t = getDictionary(lang);
  const certifications = loadSiteContent()
    .items.filter((i) => i.type === "certification")
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div className="page-width py-12">
      <h1 className="mb-6 text-2xl font-bold">{t.pages.certifications}</h1>
      {certifications.length === 0 ? (
        <p>{t.content.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certifications.map((c) => (
            <CertificationCard key={c.id} item={c} locale={lang} />
          ))}
        </div>
      )}
    </div>
  );
}
