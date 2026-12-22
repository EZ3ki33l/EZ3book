import { readFileSync } from "node:fs";
import { join } from "node:path";

// « small » n'existe que pour ez3ki33l (logo de l'en-tête, voir scripts/gen-ascii.ts).
export const readAsciiFile = (
  name: string,
  size: "wide" | "narrow" | "small",
) =>
  readFileSync(
    join(process.cwd(), "content/ascii", `${name}-${size}.txt`),
    "utf8",
  );

export function readAscii(name: string): { wide: string; narrow: string } {
  return {
    wide: readAsciiFile(name, "wide"),
    narrow: readAsciiFile(name, "narrow"),
  };
}
