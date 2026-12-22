import { expect, test } from "vitest";
import { ROBOT } from "../../lib/ascii-art.ts";
import { en } from "../../lib/i18n/dictionaries/en.ts";
import { fr } from "../../lib/i18n/dictionaries/fr.ts";

// Les images se superposent : même hauteur, et le statut au même endroit.
test("les images du robot ont la même hauteur et leur statut dans la même colonne", () => {
  for (const frame of ROBOT) {
    const lines = frame.split("\n");
    expect(lines).toHaveLength(8);
    expect(lines[2].indexOf("->")).toBe(11);
  }
});

// Sa sortie s'écrit en 8 paliers (globals.css, .neofetch-out) : en-tête, filet, 5 infos, couleurs.
test("fiche neofetch : 5 lignes d'infos dans les deux langues", () => {
  expect(fr.content.neofetch).toHaveLength(5);
  expect(en.content.neofetch).toHaveLength(5);
});
