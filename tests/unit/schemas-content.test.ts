import { describe, expect, test } from "vitest";
import { ContentItemSchema } from "../../lib/schemas/content.ts";

const certification = {
  id: "123456789012345678",
  version: 1,
  type: "certification",
  title: "Google Cybersecurity Certificate",
  issuer: "Google",
  date: "2026-11",
  link: "https://www.credly.com/badges/abc",
  text: { fr: "Certificat de cybersécurité." },
};

const project = {
  id: "123456789012345679",
  version: 1,
  type: "project",
  slug: "mon-projet",
  title: "Mon projet",
  source: "private",
  text: { en: "A private project." },
};

const accepts = (value: unknown) => ContentItemSchema.safeParse(value).success;

describe("certification", () => {
  test("accepte une certification valide", () => {
    expect(accepts(certification)).toBe(true);
  });
  test("refuse un champ inconnu", () => {
    expect(accepts({ ...certification, extra: "x" })).toBe(false);
  });
  test("refuse la version 2", () => {
    expect(accepts({ ...certification, version: 2 })).toBe(false);
  });
  test.each(["2026-13", "2026-00", "2026-1", "26-11"])(
    "refuse la date %s",
    (date) => {
      expect(accepts({ ...certification, date })).toBe(false);
    },
  );
  test("accepte la date 2026-11", () => {
    expect(accepts({ ...certification, date: "2026-11" })).toBe(true);
  });
  test("refuse un lien hors de la liste autorisée", () => {
    expect(
      accepts({ ...certification, link: "https://exemple.fr/badge" }),
    ).toBe(false);
  });
  test("refuse un texte sans fr ni en", () => {
    expect(accepts({ ...certification, text: {} })).toBe(false);
  });
  test("refuse un texte de plus de 400 points de code", () => {
    expect(accepts({ ...certification, text: { fr: "a".repeat(401) } })).toBe(
      false,
    );
  });
  test("refuse 6 étiquettes", () => {
    expect(
      accepts({ ...certification, tags: ["a", "b", "c", "d", "e", "f"] }),
    ).toBe(false);
  });
  test("accepte 5 étiquettes", () => {
    expect(accepts({ ...certification, tags: ["a", "b", "c", "d", "e"] })).toBe(
      true,
    );
  });
});

describe("project", () => {
  test("accepte une source privée, sans appel réseau", () => {
    expect(accepts(project)).toBe(true);
  });
  test("accepte une source GitHub", () => {
    expect(accepts({ ...project, source: "github:a/b" })).toBe(true);
  });
  test.each(["gitlab:a/b", "github:a", "github:a/..", "github:a/b/c"])(
    "refuse la source %s",
    (source) => {
      expect(accepts({ ...project, source })).toBe(false);
    },
  );
  test.each(["Mon-Projet", "mon_projet", "-projet", "projet-", "a--b"])(
    "refuse le slug %s",
    (slug) => {
      expect(accepts({ ...project, slug })).toBe(false);
    },
  );
  test("refuse un site en http", () => {
    expect(accepts({ ...project, site: "http://exemple.fr" })).toBe(false);
  });
});

describe("activity et article", () => {
  test("accepte une activité valide", () => {
    expect(
      accepts({
        id: "1",
        version: 1,
        type: "activity",
        title: "Capture the flag",
        text: { fr: "Je participe à des CTF." },
      }),
    ).toBe(true);
  });
  test("accepte un article réservé valide", () => {
    expect(
      accepts({
        id: "2",
        version: 1,
        type: "article",
        title: "Premier article",
        summary: { fr: "Résumé." },
        date: "2026-12",
        attachments: { fr: "article-fr.md" },
      }),
    ).toBe(true);
  });
  test("refuse un type inconnu", () => {
    expect(accepts({ ...certification, type: "unknown" })).toBe(false);
  });
});
