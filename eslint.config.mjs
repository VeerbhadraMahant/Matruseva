import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    ".agents/**",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Browser traces contain bundled third-party JavaScript, not project source.
    "test-results/**",
    "playwright-report/**",
    "coverage/**",
    "public/ocr-assets/**",
    "public/counselling-voice/engine/**",
    // Serwist-generated service worker files:
    "public/sw.js",
    "public/sw.js.map",
    "public/swe-worker*.js",
    "public/swe-worker*.js.map",
  ]),
]);

export default eslintConfig;
