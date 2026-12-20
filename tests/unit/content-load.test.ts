import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { loadSiteContent } from "../../lib/content/load.ts";

const FIXTURE = "tests/fixtures/content-with-private.json";
afterEach(() => vi.unstubAllEnvs());

test("charge un fichier JSON valide", () => {
  vi.stubEnv("CONTENT_FILE", FIXTURE);
  expect(loadSiteContent().items[0]).toMatchObject({ title: "PRIVATE-CANARY" });
});

test("un champ inconnu fait échouer", () => {
  const file = join(mkdtempSync(join(tmpdir(), "vitrine-")), "content.json");
  writeFileSync(
    file,
    JSON.stringify({ ...JSON.parse(readFileSync(FIXTURE, "utf8")), extra: 1 }),
  );
  vi.stubEnv("CONTENT_FILE", file);
  expect(() => loadSiteContent()).toThrow();
});

test("fichier absent : repli sur fallback.json", () => {
  vi.stubEnv("CONTENT_FILE", "/nonexistent/content.json");
  const fallback = JSON.parse(readFileSync("content/fallback.json", "utf8"));
  expect(loadSiteContent()).toEqual(fallback);
});
