import { expect, test } from "vitest";
import { ContactInputSchema } from "../../lib/schemas/contact.ts";
import { formatDiscordMessage } from "../../services/contact/format.ts";

// La page sécurité promet qu'un texte de 1 000 caractères, une fois chiffré, passe par le formulaire.
// Mesuré avec gpg sur la clé du site : 1 000 caractères donnent environ 1 350 caractères chiffrés.
test("un message PGP chiffré arrive intact dans Discord, retours à la ligne compris", () => {
  const body = Array.from({ length: 20 }, (_, i) =>
    `${"ABCDEFGHabcdefgh0123456789+/".repeat(3)}`.slice(i % 4, 64 + (i % 4)),
  ).join("\r\n");
  // Les navigateurs envoient les retours à la ligne du formulaire en CRLF.
  const armored = `-----BEGIN PGP MESSAGE-----\r\n\r\n${body}\r\n=Ab12\r\n-----END PGP MESSAGE-----`;
  expect(armored.length).toBeGreaterThan(1350);

  const input = ContactInputSchema.parse({
    name: "Chercheuse",
    email: "chercheuse@exemple.fr",
    message: armored,
    website: "",
    lang: "fr",
  });
  const { content } = formatDiscordMessage(input);
  expect(content).toContain(armored.replaceAll("\r\n", "\n"));
});
