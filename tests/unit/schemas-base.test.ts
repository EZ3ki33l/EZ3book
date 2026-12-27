import { describe, expect, test } from "vitest";
import { sanitizeText, boundedText } from "../../lib/schemas/text.ts";
import { httpsUrlSchema } from "../../lib/schemas/url.ts";
import { parseBuildEnv, parseContactEnv } from "../../lib/schemas/env.ts";

describe("sanitizeText", () => {
  test("retire le caractère d'inversion de lecture", () => {
    expect(sanitizeText("a\u202Eb", { multiline: false })).toBe("ab");
  });
  test("retire le caractère de largeur nulle", () => {
    expect(sanitizeText("a\u200Bb", { multiline: false })).toBe("ab");
  });
  test("garde les accents", () => {
    expect(sanitizeText("é", { multiline: false })).toBe("é");
  });
  test("normalise en NFC", () => {
    expect(sanitizeText("e\u0301", { multiline: false })).toBe("\u00E9");
  });
  test("supprime le retour à la ligne si monoligne", () => {
    expect(sanitizeText("a\nb", { multiline: false })).toBe("ab");
  });
  test("garde le retour à la ligne si multiligne", () => {
    expect(sanitizeText("a\nb", { multiline: true })).toBe("a\nb");
  });
});

describe("boundedText", () => {
  const schema = boundedText(1, 5, { multiline: false });
  test("compte en points de code : une famille d'emojis passe", () => {
    expect(schema.safeParse("👨‍👩‍👧").success).toBe(true);
  });
  test("refuse 6 emojis simples", () => {
    expect(schema.safeParse("😀😀😀😀😀😀").success).toBe(false);
  });
  test("borne le texte nettoyé : des caractères invisibles seuls échouent au minimum", () => {
    expect(schema.safeParse("\u200B\u200B").success).toBe(false);
  });
});

describe("httpsUrlSchema", () => {
  const schema = httpsUrlSchema(["www.credly.com"]);
  test("accepte une URL de l'hôte autorisé", () => {
    expect(schema.safeParse("https://www.credly.com/badges/x").success).toBe(
      true,
    );
  });
  test("accepte l'hôte en majuscules", () => {
    expect(schema.safeParse("https://WWW.Credly.com/x").success).toBe(true);
  });
  test.each([
    "http://www.credly.com/x",
    "https://user:pw@www.credly.com/",
    "https://www.credly.com.evil.io/",
    "https://www.credly.com:8443/",
    "javascript:alert(1)",
    "https://www.credly.com/\nx",
  ])("refuse %j", (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });
  test("refuse une URL de plus de 2048 caractères", () => {
    expect(
      schema.safeParse(`https://www.credly.com/${"a".repeat(2048)}`).success,
    ).toBe(false);
  });
  test("'any' accepte n'importe quel hôte https", () => {
    expect(httpsUrlSchema("any").safeParse("https://exemple.fr/").success).toBe(
      true,
    );
  });
});

describe("parseBuildEnv", () => {
  const valid = {
    DISCORD_BOT_TOKEN: "jeton-canari-123",
    DISCORD_CHANNEL_ID: "111",
    DISCORD_OWNER_ID: "222",
    GITHUB_LOGIN: "EZ3ki33l",
    SITE_ORIGIN: "https://exemple.fr",
  };
  test("accepte un environnement valide sans jeton GitHub", () => {
    expect(parseBuildEnv(valid).GITHUB_LOGIN).toBe("EZ3ki33l");
  });
  test("l'erreur nomme la variable mais ne contient jamais le jeton", () => {
    const incomplet: Record<string, string | undefined> = { ...valid };
    delete incomplet.DISCORD_CHANNEL_ID;
    expect(() => parseBuildEnv(incomplet)).toThrow(/DISCORD_CHANNEL_ID/);
    expect(() => parseBuildEnv(incomplet)).not.toThrow(/jeton-canari-123/);
  });
  test("webhook d'alerte facultatif, refusé hors de Discord sans l'écho dans l'erreur", () => {
    const withAlert = (url: string) =>
      parseBuildEnv({ ...valid, DISCORD_ALERT_WEBHOOK_URL: url });
    expect(withAlert("").DISCORD_ALERT_WEBHOOK_URL).toBeUndefined();
    const refused = () => withAlert("https://evil.io/api/webhooks/1/secret");
    expect(refused).toThrow(/DISCORD_ALERT_WEBHOOK_URL/);
    expect(refused).not.toThrow(/secret/);
  });
  test("une variable vide vaut une variable absente", () => {
    expect(() => parseBuildEnv({ ...valid, DISCORD_OWNER_ID: "" })).toThrow(
      /DISCORD_OWNER_ID/,
    );
  });
});

describe("parseContactEnv", () => {
  const valid = {
    DISCORD_WEBHOOK_URL: "https://discord.com/api/webhooks/1/secret-canari",
    ALLOWED_ORIGIN: "https://exemple.fr",
    PORT: "8080",
  };
  test("accepte un environnement valide et convertit PORT", () => {
    expect(parseContactEnv(valid).PORT).toBe(8080);
  });
  test.each([
    "http://discord.com/api/webhooks/1/secret-canari",
    "https://discord.com.evil.io/api/webhooks/1/secret-canari",
    "https://discord.com/autre/chemin/secret-canari",
  ])("refuse le webhook %s sans l'écho dans l'erreur", (url) => {
    expect(() =>
      parseContactEnv({ ...valid, DISCORD_WEBHOOK_URL: url }),
    ).toThrow(/DISCORD_WEBHOOK_URL/);
    expect(() =>
      parseContactEnv({ ...valid, DISCORD_WEBHOOK_URL: url }),
    ).not.toThrow(/secret-canari/);
  });
  test("webhook d'alerte facultatif, validé comme l'autre", () => {
    const url = "https://discord.com/api/webhooks/2/secret-canari";
    expect(parseContactEnv(valid).DISCORD_ALERT_WEBHOOK_URL).toBeUndefined();
    expect(
      parseContactEnv({ ...valid, DISCORD_ALERT_WEBHOOK_URL: url })
        .DISCORD_ALERT_WEBHOOK_URL,
    ).toBe(url);
    expect(() =>
      parseContactEnv({
        ...valid,
        DISCORD_ALERT_WEBHOOK_URL: "https://exemple.fr/secret-canari",
      }),
    ).toThrow(/^(?!.*secret-canari).*DISCORD_ALERT_WEBHOOK_URL/);
  });
  test("refuse un PORT hors bornes", () => {
    expect(() => parseContactEnv({ ...valid, PORT: "70000" })).toThrow(/PORT/);
  });
});
