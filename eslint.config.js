import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y-x";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

// Ce que chaque dossier peut importer du reste du projet.
const PROJECT_IMPORTS = {
  "packages/core": [],
  "packages/ui": [],
  "apps/api": ["core"],
  "apps/web": ["core", "ui"],
};

/** Refuse les paquets non autorisés et les chemins qui sortent du dossier. */
function restrictProjectImports([directory, allowed]) {
  const ownName = directory.split("/")[1];
  const allowedNames = [ownName, ...allowed].join("|");
  const forbiddenPackage = `^@openvolt\\W(?!(${allowedNames})(\\W|$))`;
  const otherFolder =
    "^\\.\\W*((apps|packages)\\W|(api|web|core|ui)\\W(src|test|e2e)(\\W|$))";
  const pattern = `/${forbiddenPackage}|${otherFolder}/`;

  return {
    files: [`${directory}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: `:matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType)[source.value=${pattern}]`,
          message:
            "Import interdit entre dossiers : voir « Organisation » dans docs/standards-de-code.md.",
        },
      ],
    },
  };
}

export default tseslint.config(
  {
    ignores: [
      "**/dist/",
      "**/.wrangler/",
      "**/playwright-report/",
      "**/test-results/",
      "**/*.gen.ts",
      ".agents/",
      ".claude/",
    ],
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  {
    plugins: { "simple-import-sort": simpleImportSort, unicorn },
    rules: {
      // Structure : un code qui dépasse ces limites se lit mal d'une traite.
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 3],
      "no-else-return": "error",
      "no-nested-ternary": "error",

      // Conventions
      curly: "error",
      eqeqeq: "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "object-shorthand": "error",
      "prefer-const": "error",
      "simple-import-sort/exports": "error",
      "simple-import-sort/imports": "error",
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-definitions": ["error", "type"],
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
  {
    files: ["**/*.tsx"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.configs.strict],
  },
  ...Object.entries(PROJECT_IMPORTS).map(restrictProjectImports),
);
