import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";

const script = readFileSync("public/lang-redirect.js", "utf-8");

test.each([
  [["en-GB", "en"], "/en/"],
  [["en-US"], "/en/"],
  [["EN"], "/en/"],
  [["fr-CA"], "/fr/"],
  [["de-DE"], "/fr/"],
  // Seule la première langue compte, comme la règle nginx.
  [["de-DE", "en"], "/fr/"],
  [["*"], "/fr/"],
  [[], "/fr/"],
])("lang-redirect.js : %j mène à %s", (languages, expected) => {
  let target = "";
  runInNewContext(script, {
    navigator: { languages },
    location: { replace: (url: string) => (target = url) },
  });
  expect(target).toBe(expected);
});
