import { defineConfig } from "vitest/config";

// Tests d'infrastructure : construisent des images et lancent des conteneurs (Docker requis).
export default defineConfig({
  test: {
    include: ["tests/infra/**/*.test.ts"],
    environment: "node",
    testTimeout: 600_000,
    hookTimeout: 900_000,
    fileParallelism: false,
  },
});
