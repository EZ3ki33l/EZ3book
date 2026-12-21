// Outil de développement : lancé à la main (`pnpm run gen:shots`), jamais par le job de construction.
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { loadSiteContent } from "../lib/content/load.ts";

const OUT = "public/shots";
const sites = loadSiteContent().items.flatMap((i) =>
  i.type === "project" && i.site ? [{ slug: i.slug, url: i.site }] : [],
);

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  for (const { slug, url } of sites) {
    await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- slug validé par ProjectSchema ([a-z0-9-])
    await page.screenshot({ path: `${OUT}/${slug}.png` });
    console.log(`${OUT}/${slug}.png`);
  }
} finally {
  await browser.close();
}
