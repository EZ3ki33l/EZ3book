import { expect, test } from "vitest";
import { pageMetadata } from "../../lib/i18n/metadata.ts";

test("hreflang : URL absolues construites sur l'origine du site (exigé par Lighthouse)", () => {
  const meta = pageMetadata("projets/", "Projets");
  const base = meta.metadataBase as URL;
  expect(base.protocol).toBe("https:");
  const { fr, en } = meta.alternates?.languages as Record<string, string>;
  expect(new URL(fr, base).href).toBe(`${base.origin}/fr/projets/`);
  expect(new URL(en, base).href).toBe(`${base.origin}/en/projets/`);
});
