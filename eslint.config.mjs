import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import security from "eslint-plugin-security";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  security.configs.recommended,
  {
    // Interdit les moyens classiques d'exécuter ou d'injecter du code venu de l'extérieur.
    rules: {
      "no-eval": "error",
      "no-new-func": "error",
      "react/no-danger": "error",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Générés ou produits par les outils.
    "releases/**",
    ".generated/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
