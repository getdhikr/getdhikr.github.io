import js from "@eslint/js";
import globals from "globals";
export default [
  { ignores: ["dist/**", "test-results/**", "public/nvidia-v1/ort*.mjs"] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { "no-empty": ["error", { allowEmptyCatch: true }] },
  },
];
