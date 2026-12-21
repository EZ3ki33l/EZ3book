import { expect, test } from "vitest";
import { localeFromLanguages } from "../../lib/i18n/locales.ts";

test.each([
  [["en-GB", "en"], "en"],
  [["en-US"], "en"],
  [["EN"], "en"],
  [["fr-CA"], "fr"],
  [["de-DE"], "fr"],
  // Seule la première langue compte, comme la règle nginx de la tâche 12.
  [["de-DE", "en"], "fr"],
  [["*"], "fr"],
  [[], "fr"],
])("localeFromLanguages(%j) vaut %s", (languages, expected) => {
  expect(localeFromLanguages(languages)).toBe(expected);
});
