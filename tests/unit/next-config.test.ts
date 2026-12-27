import { expect, test } from "vitest";
import nextConfig from "../../next.config.ts";

// Next l'écrit dans un script en ligne : aléatoire, il changerait les empreintes CSP à chaque construction.
test("identifiant de construction fixe", async () => {
  const id = await nextConfig.generateBuildId?.();
  expect(id).toBeTypeOf("string");
  expect(await nextConfig.generateBuildId?.()).toBe(id);
});
