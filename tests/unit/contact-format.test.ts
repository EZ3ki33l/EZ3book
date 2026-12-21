import { describe, expect, test } from "vitest";
import { formatDiscordMessage } from "../../services/contact/format.ts";

const input = (over: Record<string, string> = {}) => ({
  name: "Alice",
  email: "alice@exemple.fr",
  message: "Bonjour, je voudrais échanger avec vous.",
  website: "" as const,
  lang: "fr" as const,
  ...over,
});

describe("formatDiscordMessage", () => {
  test("désactive toute mention", () => {
    expect(formatDiscordMessage(input()).allowed_mentions).toEqual({
      parse: [],
    });
  });

  test("@everyone, @here et <@id> ne ressortent jamais bruts, dans aucun champ", () => {
    const { content } = formatDiscordMessage(
      input({
        name: "@everyone",
        message: "salut @here et <@123456789> et <@&42> et <#7> @EVERYONE",
      }),
    );
    expect(content).not.toMatch(/@everyone|@here|<@|<#/i);
    expect(content).toContain("everyone");
    expect(content).toContain("123456789");
  });

  test("une adresse email reste intacte", () => {
    expect(formatDiscordMessage(input()).content).toContain("alice@exemple.fr");
  });

  test("les backticks du visiteur ne peuvent pas fermer le bloc de code", () => {
    const { content } = formatDiscordMessage(
      input({ message: "```\n@everyone\n``` et `x` encore" }),
    );
    // Seuls les trois backticks d'ouverture et les trois de fermeture subsistent.
    expect(content.match(/`/g)).toHaveLength(6);
    expect(content.startsWith("**")).toBe(true);
    expect(content.endsWith("```")).toBe(true);
  });

  test("≤ 2000 caractères même avec 1500 points de code multi-octets", () => {
    const { content } = formatDiscordMessage(
      input({ message: "😀".repeat(1500), name: "é".repeat(80) }),
    );
    expect(content.length).toBeLessThanOrEqual(2000);
    expect(content.endsWith("```")).toBe(true);
    // Aucune moitié de paire de substitution à la coupe.
    expect(content).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });

  test("un message court n'est pas tronqué", () => {
    const { content } = formatDiscordMessage(input());
    expect(content).toContain("je voudrais échanger avec vous.");
    expect(content).not.toContain("…");
  });
});
