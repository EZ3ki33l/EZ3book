import { expect, test } from "vitest";
import { percent, shares } from "../../lib/content/languages.ts";

test("parts de chaque langage, total nul sans division par zéro", () => {
  expect(
    shares([
      { name: "TypeScript", bytes: 3 },
      { name: "CSS", bytes: 1 },
    ]),
  ).toEqual([
    { name: "TypeScript", share: 0.75 },
    { name: "CSS", share: 0.25 },
  ]);
  expect(shares([{ name: "Vide", bytes: 0 }])).toEqual([
    { name: "Vide", share: 0 },
  ]);
});

test("une part minuscule mais non nulle ne s'affiche pas « 0 % »", () => {
  const nbsp = (s: string) => s.replace(/\s/g, " ");
  expect(nbsp(percent(0.969, "fr"))).toBe("96,9 %");
  expect(nbsp(percent(0.0001, "fr"))).toBe("< 0,1 %");
  expect(nbsp(percent(0, "fr"))).toBe("0 %");
  expect(percent(0.0001, "en")).toBe("< 0.1%");
});
