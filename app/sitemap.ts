import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n/locales";
import { PAGE_PATHS, SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return LOCALES.flatMap((lang) =>
    PAGE_PATHS.map((path) => ({ url: `${SITE_ORIGIN}/${lang}/${path}` })),
  );
}
