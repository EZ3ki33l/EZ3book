import { describe, expect, test } from "vitest";
import { hasLocale, DEFAULT_LOCALE, LOCALES } from "../../lib/i18n/locales";
import { getDictionary } from "../../lib/i18n/get-dictionary";
import { pickLocalized } from "../../lib/i18n/pick";
import { fr } from "../../lib/i18n/dictionaries/fr";
import { en } from "../../lib/i18n/dictionaries/en";

// Aplatit un objet imbriqué en chemins de clés ("nav.projects").
function keyPaths(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? keyPaths(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe("dictionnaires", () => {
  test("fr et en ont exactement les mêmes chemins de clés", () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(fr).sort());
  });

  test("aucune valeur vide", () => {
    for (const dict of [fr, en]) {
      const values = keyPaths(dict).map((path) =>
        path.split(".").reduce<unknown>((o, k) => (o as never)[k], dict),
      );
      expect(values.every((v) => typeof v === "string" && v.length > 0)).toBe(
        true,
      );
    }
  });

  test("getDictionary renvoie le dictionnaire de la langue", () => {
    expect(getDictionary("fr")).toBe(fr);
    expect(getDictionary("en")).toBe(en);
  });
});

describe("locales", () => {
  test("hasLocale", () => {
    expect(hasLocale("fr")).toBe(true);
    expect(hasLocale("en")).toBe(true);
    expect(hasLocale("de")).toBe(false);
    expect(hasLocale("")).toBe(false);
    expect(hasLocale("FR")).toBe(false);
  });

  test("la langue par défaut fait partie des langues", () => {
    expect(LOCALES).toContain(DEFAULT_LOCALE);
  });
});

describe("pickLocalized", () => {
  test("langue manquante : repli sur l'autre avec mention", () => {
    expect(pickLocalized({ fr: "a" }, "en")).toEqual({
      value: "a",
      fallback: true,
    });
    expect(pickLocalized({ en: "b" }, "fr")).toEqual({
      value: "b",
      fallback: true,
    });
  });

  test("langue présente : pas de repli", () => {
    expect(pickLocalized({ fr: "a", en: "b" }, "en")).toEqual({
      value: "b",
      fallback: false,
    });
    expect(pickLocalized({ fr: "a", en: "b" }, "fr")).toEqual({
      value: "a",
      fallback: false,
    });
  });
});
