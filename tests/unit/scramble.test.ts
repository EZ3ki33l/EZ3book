import { expect, test } from "vitest";
import { scrambled, torn } from "../../lib/scramble.ts";

const banner = " _  _\n| || |\n|_||_|";

test("brouillé, un texte garde sa forme : blancs, sauts de ligne et longueurs", () => {
  const out = scrambled(banner, 0);
  expect(out).not.toBe(banner);
  expect(out.split("\n").map((l) => l.length)).toEqual([5, 6, 6]);
  expect([...out].filter((c) => c === " ")).toHaveLength(5);
});

test("la recomposition avance colonne par colonne, sur toutes les lignes", () => {
  const half = scrambled(banner, 0.5, () => 0).split("\n");
  expect(half.map((l) => l.slice(0, 3))).toEqual([" _ ", "| |", "|_|"]);
  expect(half[1].slice(3)).toBe("! !");
  expect(scrambled(banner, 1)).toBe(banner);
});

test("déchirure : une ligne glisse de côté, ou rien ne bouge", () => {
  // 0,99 : aucune ligne ne glisse, aucun caractère ne saute.
  expect(torn(banner, () => 0.99)).toBe(banner);
  // 0,2 : chaque ligne glisse d'une colonne à droite, sans caractère sauté.
  expect(torn(banner, () => 0.2)).toBe(
    banner
      .split("\n")
      .map((line) => ` ${line}`)
      .join("\n"),
  );
  // 0,1 : chaque ligne perd sa première colonne ; 0,01 : en plus, ses caractères sautent.
  expect(torn("ab\ncd", () => 0.1)).toBe("b\nd");
  expect(torn("ab\ncd", () => 0.01)).toBe("!\n!");
});
