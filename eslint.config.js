import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/", "**/.wrangler/", ".agents/", ".claude/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
);
