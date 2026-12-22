// Effets de texte : les titres se brouillent puis se recomposent à l'arrivée ; le logo se déchire.
const GLYPHS = "!#$%&*+/<=>?@^_|~";

// Les colonnes avant `progress` (0 à 1) sont rendues, les autres tirées au hasard. Les blancs restent :
// une bannière ASCII garde sa forme pendant l'effet.
export function scrambled(
  text: string,
  progress: number,
  random = Math.random,
) {
  const lines = text.split("\n");
  const done = progress * Math.max(...lines.map((line) => line.length));
  return lines
    .map((line) =>
      [...line]
        .map((ch, i) =>
          i < done || ch === " "
            ? ch
            : GLYPHS.charAt(Math.floor(random() * GLYPHS.length)),
        )
        .join(""),
    )
    .join("\n");
}

// Une image de déchirure : une ligne sur trois glisse de 1 à 3 colonnes, et quelques caractères sautent,
// comme un signal qui décroche.
export function torn(text: string, random = Math.random) {
  return text
    .split("\n")
    .map((line) => {
      const r = random();
      const shifted =
        r < 1 / 6
          ? line.slice(1 + Math.floor(random() * 2))
          : r < 1 / 3
            ? " ".repeat(1 + Math.floor(random() * 3)) + line
            : line;
      return [...shifted]
        .map((ch) =>
          ch !== " " && random() < 0.04
            ? GLYPHS.charAt(Math.floor(random() * GLYPHS.length))
            : ch,
        )
        .join("");
    })
    .join("\n");
}

const originals = new WeakMap<Text, string>();
const running = new WeakMap<Text, number>();

// Joue `frame(texte d'origine, avancement de 0 à 1)` pendant `ms`, puis rend le texte d'origine. Agit sur
// le nœud texte lui-même, que React garde comme sien ; relancé en cours de route, l'effet repart du
// texte d'origine.
function play(
  node: Text,
  ms: number,
  frame: (text: string, progress: number) => string,
) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const text = originals.get(node) ?? node.data;
  originals.set(node, text);
  cancelAnimationFrame(running.get(node) ?? 0);
  const start = performance.now();
  const step = (now: number) => {
    // L'horodatage d'une image précède un peu `start` : sans plancher, la première serait vide.
    const progress = Math.max(0, (now - start) / ms);
    node.data = progress < 1 ? frame(text, progress) : text;
    if (progress < 1) running.set(node, requestAnimationFrame(step));
  };
  running.set(node, requestAnimationFrame(step));
}

export const scramble = (node: Text, ms: number) => play(node, ms, scrambled);

// Une nouvelle déchirure toutes les 60 ms.
export const glitch = (node: Text, ms: number) => {
  let image = "";
  let at = -1;
  play(node, ms, (text, progress) => {
    const n = Math.floor((progress * ms) / 60);
    if (n !== at) [image, at] = [torn(text), n];
    return image;
  });
};
