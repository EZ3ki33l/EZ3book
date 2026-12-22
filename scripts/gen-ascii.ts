import { mkdirSync, writeFileSync } from "node:fs";
import figlet from "figlet";

const OUT = "content/ascii";
const BANNERS: Record<string, string> = {
  ez3ki33l: "EZ3KI33L",
  "404": "404",
  "no-shot": "N/A",
  hello: "HELLO",
};

mkdirSync(OUT, { recursive: true });

for (const [name, text] of Object.entries(BANNERS)) {
  for (const [size, font] of [
    ["wide", "Standard"],
    ["narrow", "Mini"],
  ] as const) {
    writeFileSync(
      `${OUT}/${name}-${size}.txt`,
      figlet.textSync(text, { font }) + "\n",
    );
  }
}

// En-tête sur téléphone et une fois réduit : « Small » reste lisible en petit, contrairement à « Mini ».
writeFileSync(
  `${OUT}/ez3ki33l-small.txt`,
  figlet.textSync(BANNERS.ez3ki33l, { font: "Small" }) + "\n",
);
