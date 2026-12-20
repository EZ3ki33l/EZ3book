import { readFileSync } from "node:fs";
import { join } from "node:path";

export function readAscii(name: string): { wide: string; narrow: string } {
  const read = (size: "wide" | "narrow") =>
    readFileSync(
      join(process.cwd(), "content/ascii", `${name}-${size}.txt`),
      "utf8",
    );
  return { wide: read("wide"), narrow: read("narrow") };
}
