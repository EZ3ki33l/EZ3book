import { describe, expect, test } from "vitest";
import { parseMessage } from "../../lib/discord/parse-message.ts";

const ID = "123456789012345678";
const certification = [
  "type: certification",
  "version: 1",
  "titre: Google Cybersecurity Certificate",
  "organisme: Google",
  "date: 2026-11",
  "lien: https://www.credly.com/badges/abc",
  "etiquettes: securite, google",
  "fr: Certificat de cybersécurité.",
  "en: Cybersecurity certificate.",
].join("\n");

const reasonsOf = (content: string) => {
  const result = parseMessage(content, ID);
  if (result.ok) throw new Error("rejet attendu");
  return result.reasons;
};

describe("parseMessage", () => {
  test("accepte une certification valide", () => {
    const result = parseMessage(certification, ID);
    expect(result).toEqual({
      ok: true,
      item: {
        id: ID,
        version: 1,
        type: "certification",
        title: "Google Cybersecurity Certificate",
        issuer: "Google",
        date: "2026-11",
        link: "https://www.credly.com/badges/abc",
        tags: ["securite", "google"],
        text: {
          fr: "Certificat de cybersécurité.",
          en: "Cybersecurity certificate.",
        },
      },
    });
  });

  test("clés insensibles à la casse, lignes vides ignorées", () => {
    const mixed = certification
      .replace("type:", "TYPE:")
      .replace(/\n/g, "\n\n");
    expect(parseMessage(mixed, ID).ok).toBe(true);
  });

  test("texte fr multiligne jusqu'à la clé suivante", () => {
    const content = certification.replace(
      "fr: Certificat de cybersécurité.",
      "fr: Ligne un\nligne deux",
    );
    const result = parseMessage(content, ID);
    expect(result.ok && result.item.type === "certification").toBe(true);
    if (result.ok && result.item.type === "certification")
      expect(result.item.text.fr).toBe("Ligne un\nligne deux");
  });

  test("clé répétée rejetée", () => {
    expect(reasonsOf(`${certification}\ntitre: Autre`)).toContain(
      "duplicate key: titre",
    );
  });

  test("clé inconnue rejetée", () => {
    expect(reasonsOf(`${certification}\nsecret: x`)).toContain(
      "unknown key: secret",
    );
  });

  test("ligne sans deux-points rejetée", () => {
    expect(reasonsOf(`bonjour\n${certification}`).length).toBeGreaterThan(0);
  });

  test("version 2 rejetée, version absente rejetée", () => {
    expect(
      parseMessage(certification.replace("version: 1", "version: 2"), ID).ok,
    ).toBe(false);
    expect(parseMessage(certification.replace("version: 1\n", ""), ID).ok).toBe(
      false,
    );
  });

  test("message de 2001 caractères rejeté", () => {
    const long = `${certification}\nen: ${"x".repeat(2001)}`;
    expect(reasonsOf(long)).toContain("message too long");
  });

  test("type inconnu rejeté", () => {
    expect(
      parseMessage(certification.replace("certification", "unknown"), ID).ok,
    ).toBe(false);
  });

  test("U+202E dans une valeur est retiré", () => {
    const result = parseMessage(
      certification.replace("organisme: Google", "organisme: Goo\u202Egle"),
      ID,
    );
    expect(
      result.ok && result.item.type === "certification" && result.item.issuer,
    ).toBe("Google");
  });

  test("texte en arabe accepté et borné en points de code", () => {
    const arabic = "مرحبا بالعالم ".repeat(20).trim();
    expect(
      parseMessage(
        certification.replace(
          "en: Cybersecurity certificate.",
          `en: ${arabic}`,
        ),
        ID,
      ).ok,
    ).toBe(true);
    const tooLong = "ع".repeat(401);
    expect(
      parseMessage(
        certification.replace(
          "en: Cybersecurity certificate.",
          `en: ${tooLong}`,
        ),
        ID,
      ).ok,
    ).toBe(false);
  });

  test("projet avec slug, source et mise en avant", () => {
    const result = parseMessage(
      [
        "type: project",
        "version: 1",
        "slug: mon-projet",
        "titre: Mon projet",
        "source: private",
        "site: https://exemple.fr/",
        "vedette: true",
        "fr: Un projet.",
      ].join("\n"),
      ID,
    );
    expect(result.ok && result.item).toMatchObject({
      type: "project",
      slug: "mon-projet",
      featured: true,
      site: "https://exemple.fr/",
    });
  });

  test("200 chaînes aléatoires : jamais d'exception", () => {
    let seed = 42;
    const rand = () =>
      (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
    const pieces = [
      "type:",
      "version:",
      " 1",
      "\n",
      "fr:",
      "titre:",
      "\u202E",
      "__proto__:",
      "constructor: x",
      "💥",
      "ع",
      ":",
      " ",
      "certification",
      "\u0000",
    ];
    for (let i = 0; i < 200; i++) {
      const input = Array.from(
        { length: 1 + Math.floor(rand() * 40) },
        () => pieces[Math.floor(rand() * pieces.length)],
      ).join("");
      const result = parseMessage(input, ID);
      expect(typeof result.ok).toBe("boolean");
    }
  });
});
