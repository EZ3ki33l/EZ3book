import { describe, expect, test } from "vitest";
import { ContactInputSchema } from "../../lib/schemas/contact.ts";

const valid = {
  name: "Alice",
  email: "alice@exemple.fr",
  message: "Bonjour, je voudrais échanger avec vous.",
  website: "",
  lang: "fr",
};

const accepts = (value: unknown) => ContactInputSchema.safeParse(value).success;

describe("ContactInputSchema", () => {
  test("accepte un message valide, sans startedAt", () => {
    expect(accepts(valid)).toBe(true);
  });
  test("accepte un startedAt numérique", () => {
    expect(accepts({ ...valid, startedAt: 1766000000000 })).toBe(true);
  });
  test("refuse un champ inconnu", () => {
    expect(accepts({ ...valid, extra: "x" })).toBe(false);
  });
  test("refuse un champ piège rempli", () => {
    expect(accepts({ ...valid, website: "http://spam.example" })).toBe(false);
  });
  test("refuse un email invalide", () => {
    expect(accepts({ ...valid, email: "pas-un-email" })).toBe(false);
  });
  test("refuse un email avec retour à la ligne", () => {
    expect(accepts({ ...valid, email: "a@exemple.fr\nbcc: x@y.z" })).toBe(
      false,
    );
  });
  test("refuse un message de 9 points de code", () => {
    expect(accepts({ ...valid, message: "a".repeat(9) })).toBe(false);
  });
  test("accepte un message de 1500 points de code", () => {
    expect(accepts({ ...valid, message: "a".repeat(1500) })).toBe(true);
  });
  test("refuse un message de 1501 points de code", () => {
    expect(accepts({ ...valid, message: "a".repeat(1501) })).toBe(false);
  });
  test("refuse une langue inconnue", () => {
    expect(accepts({ ...valid, lang: "de" })).toBe(false);
  });
  test("refuse un nom vide après nettoyage", () => {
    expect(accepts({ ...valid, name: "\u200B" })).toBe(false);
  });
});
