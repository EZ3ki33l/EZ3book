import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { IDENTITY } from "../../content/identity.ts";

test("la clé publiée est bien publique et correspond à l'empreinte affichée", () => {
  const armored = readFileSync("public/pgp-key.asc", "utf-8");
  expect(armored).toContain("BEGIN PGP PUBLIC KEY BLOCK");
  expect(armored).not.toContain("PRIVATE KEY");
  const data = Buffer.from(armored.split("\n\n")[1].split("\n=")[0], "base64");
  // Premier paquet : la clé principale (en-tête 0x98, longueur sur un octet). Empreinte v4 (RFC 4880 §12.2).
  expect(data[0]).toBe(0x98);
  const fingerprint = createHash("sha1")
    .update(Buffer.from([0x99, 0, data[1]]))
    .update(data.subarray(2, 2 + data[1]))
    .digest("hex")
    .toUpperCase();
  expect(fingerprint).toBe(IDENTITY.pgpFingerprint.replaceAll(" ", ""));
});
