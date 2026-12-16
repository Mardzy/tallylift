// ESLint flat config. It follows Fluent UI v9's own config (@fluentui/eslint-plugin's flat/react in
// microsoft/fluentui) and adds the TallyLift rules from the cleanup plan. See .github/README.md#lint-and-formatting.
//
// Two levels:
// - New code: src/app, src/ui, src/shared and src/features pass every rule below from day one.
// - Legacy: every other path. The rules today's code breaks are switched off for it in one block near the end, so a
//   cleanup slice turns a rule back on by moving its files into the new folders, never by editing that list.
import js from '@eslint/js';
import { fixupPluginRules } from '@eslint/compat';
import griffel from '@griffel/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import fluentui from './eslint-rules/fluentui.js';

const NEW_CODE = ['src/app/**', 'src/ui/**', 'src/shared/**', 'src/features/**'];
const TEST_FILES = ['test/**', 'e2e/**', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'];
const NODE_FILES = ['scripts/**', '.claude/**', '*.config.{js,ts}', 'eslint-rules/**', '.pnpmfile.cjs', ...TEST_FILES];

/** Fluent core rules (configs/core.js). */
const fluentCoreRules = {
  curly: ['error', 'all'],
  'dot-notation': 'error',
  eqeqeq: ['error', 'always'],
  'guard-for-in': 'error',
  'no-alert': 'error',
  'no-bitwise': 'error',
  'no-caller': 'error',
  'no-console': 'error',
  'no-constant-condition': 'error',
  'no-debugger': 'error',
  'no-duplicate-case': 'error',
  'no-empty': 'error',
  'no-eval': 'error',
  'no-new-wrappers': 'error',
  'no-restricted-globals': [
    'error',
    ...['blur', 'close', 'focus', 'length', 'name', 'parent', 'self', 'stop'].map(name => ({
      name,
      message: `"${name}" refers to a DOM global. Did you mean to reference a local value instead?`,
    })),
  ],
  'no-restricted-properties': [
    'error',
    { object: 'describe', property: 'only', message: 'describe.only should only be used during test development' },
    { object: 'it', property: 'only', message: 'it.only should only be used during test development' },
    { object: 'test', property: 'only', message: 'test.only should only be used during test development' },
  ],
  'no-var': 'error',
  'prefer-const': 'error',
  'prefer-arrow-callback': 'error',
  radix: ['error', 'always'],
  'object-shorthand': 'warn',
  'no-cond-assign': 'off',
  'no-case-declarations': 'off',
  'no-control-regex': 'off',
  'no-prototype-builtins': 'off',
  'no-useless-escape': 'off',
  'no-empty-character-class': 'off',
  '@typescript-eslint/no-empty-function': 'error',
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/prefer-namespace-keyword': 'error',
  '@typescript-eslint/ban-ts-comment': 'error',
  '@typescript-eslint/no-shadow': ['error', { hoist: 'all' }],
  // TypeScript's noUnusedLocals and noUnusedParameters already report these.
  '@typescript-eslint/no-unused-vars': 'off',
};

/** Fluent's React rules (configs/react/config.js): react, griffel, react-hooks and jsx-a11y. */
const fluentReactRules = {
  '@griffel/hook-naming': 'error',
  '@griffel/no-shorthands': 'error',
  '@griffel/pseudo-element-naming': 'error',
  '@griffel/styles-file': 'error',
  '@griffel/top-level-styles': 'error',
  '@griffel/no-invalid-shorthand-argument': 'error',
  '@griffel/no-deprecated-shorthands': 'error',
  'react/jsx-key': 'error',
  'react/jsx-no-bind': [
    'error',
    {
      allowArrowFunctions: false,
      allowFunctions: false,
      allowBind: false,
      ignoreDOMComponents: true,
      ignoreRefs: true,
    },
  ],
  'react/no-string-refs': 'error',
  'react/self-closing-comp': 'error',
  'react/no-danger': 'warn',
  'react-hooks/exhaustive-deps': 'error',
  'react-hooks/rules-of-hooks': 'error',
  // Fluent also runs the React Compiler rules from react-hooks' recommended-latest.
  ...Object.fromEntries(
    Object.entries(reactHooks.configs.flat['recommended-latest'].rules).filter(
      ([key]) => key !== 'react-hooks/rules-of-hooks' && key !== 'react-hooks/exhaustive-deps',
    ),
  ),
  'jsx-a11y/tabindex-no-positive': 'error',
  // Fluent's offs from airbnb's react-a11y set: Fluent components carry their own roles and keyboard handling.
  'jsx-a11y/anchor-is-valid': 'off',
  'jsx-a11y/click-events-have-key-events': 'off',
  'jsx-a11y/control-has-associated-label': 'off',
  'jsx-a11y/interactive-supports-focus': 'off',
  'jsx-a11y/label-has-associated-control': 'off',
  'jsx-a11y/no-noninteractive-element-interactions': 'off',
  'jsx-a11y/no-static-element-interactions': 'off',
  'jsx-a11y/role-has-required-aria-props': 'off',
  'jsx-a11y/role-supports-aria-props': 'off',
  'jsx-a11y/no-redundant-roles': 'off',
  'jsx-a11y/no-noninteractive-tabindex': 'off',
};

/** Rules that need type information (Fluent's typeAwareRules, plus async rules for the store's promises). */
const typeAwareRules = {
  '@typescript-eslint/no-deprecated': 'error',
  '@typescript-eslint/no-floating-promises': 'error',
  '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
  '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports', disallowTypeAnnotations: false }],
};

/** TallyLift rules for new code. */
const TEXT = "UI text comes from the feature's strings.ts.";
const RAW = 'Use a Fluent token, or a named constant in src/ui/tokens.ts.';
const newCodeSyntax = [
  // Fluent v9: one way to import React.
  {
    selector: "ImportDeclaration[source.value='react'] ImportSpecifier[importKind!='type']",
    message: "Avoid named imports from 'react'. Use 'import * as React from \"react\"' instead.",
  },
  // Text props. jsx-no-literals' noAttributeStrings would also flag Fluent's enum props such as appearance="primary".
  ...['Literal', 'TemplateLiteral', 'JSXExpressionContainer > Literal', 'JSXExpressionContainer > TemplateLiteral'].map(
    value => ({
      selector: `JSXAttribute[name.name=/^(aria-label|aria-description|label|title|placeholder|alt|hint|validationMessage)$/] > ${value}`,
      message: TEXT,
    }),
  ),
  { selector: "CallExpression[callee.name='showToast'] > :matches(Literal, TemplateLiteral)", message: TEXT },
];
const rawValueSyntax = [
  { selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b/]', message: RAW },
  { selector: 'Literal[value=/\\b(rgba?|hsla?)\\(/]', message: RAW },
  { selector: 'Literal[value=/\\d+px\\b/]', message: RAW },
  { selector: 'Property > Literal[raw=/^\\d+(\\.\\d+)?$/]', message: RAW },
];
const NO_STYLE = { propName: 'style', message: 'Style with makeStyles in a use<Name>Styles.styles.ts file.' };
const newCodeRules = {
  '@fluentui/ban-context-export': 'error',
  '@fluentui/no-context-default-value': ['error', { imports: ['react', '@fluentui/react-context-selector'] }],
  'no-restricted-syntax': ['error', ...newCodeSyntax],
  // Replaces the core rule's list for new code, so it repeats the .only bans.
  'no-restricted-properties': [
    'error',
    { object: 'React', property: 'forwardRef', message: 'React 19 takes ref as a prop: no forwardRef.' },
    { object: 'describe', property: 'only', message: 'describe.only should only be used during test development' },
    { object: 'it', property: 'only', message: 'it.only should only be used during test development' },
    { object: 'test', property: 'only', message: 'test.only should only be used during test development' },
  ],
  'react/forbid-dom-props': ['error', { forbid: [NO_STYLE] }],
  'react/forbid-component-props': ['error', { forbid: [NO_STYLE] }],
  'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }],
  'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
};

/**
 * Boundaries between the new folders: imports point down. That a feature never imports another feature is checked
 * by the boundary unit test, since a relative path alone can't tell which feature it lands in.
 */
const boundary = (...patterns) => ['error', { patterns }];
const noFeatures = { group: ['**/features/**'], message: "Only a feature's own files and app/ import a feature." };
const noApp = { group: ['**/app/**'], message: 'Nothing imports app/.' };
const noShared = { group: ['**/shared/**'], message: 'ui/ is generic: it never imports shared/.' };
const noData = { group: ['**/data/**'], message: 'ui/ takes everything as props: no data access.' };

export default defineConfig(
  globalIgnores([
    'dist/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'src-tauri/**',
    'sample-data/**',
    'test/fixtures/**',
    'e2e/visual/__screenshots__/**',
  ]),

  js.configs.recommended,
  tseslint.configs.recommended,

  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    languageOptions: { globals: { ...globals.browser } },
    rules: fluentCoreRules,
  },
  {
    files: NODE_FILES,
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: typeAwareRules,
  },

  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: {
      react: fixupPluginRules(react),
      'react-hooks': reactHooks,
      'jsx-a11y': fixupPluginRules(jsxA11y),
      '@griffel': fixupPluginRules(griffel),
      '@fluentui': fluentui,
    },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    settings: { react: { version: 'detect' } },
    rules: { ...jsxA11y.flatConfigs.recommended.rules, ...fluentReactRules },
  },

  { files: NEW_CODE, rules: newCodeRules },
  { files: ['src/ui/**'], rules: { 'no-restricted-imports': boundary(noFeatures, noApp, noShared, noData) } },
  { files: ['src/shared/**'], rules: { 'no-restricted-imports': boundary(noFeatures, noApp) } },
  { files: ['src/features/**'], rules: { 'no-restricted-imports': boundary(noApp) } },
  {
    // Raw values in styles files of new code.
    files: NEW_CODE.map(dir => `${dir}/*.styles.ts`),
    rules: { 'no-restricted-syntax': ['error', ...newCodeSyntax, ...rawValueSyntax] },
  },

  // Legacy quarantine: rules today's code breaks, off everywhere except the new folders. Each cleanup slice moves
  // files into the new folders; once nothing legacy breaks a rule, delete its line here.
  {
    ignores: NEW_CODE,
    rules: {
      '@typescript-eslint/no-shadow': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-deprecated': 'off',
      'dot-notation': 'off',
      'preserve-caught-error': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: NEW_CODE,
    rules: {
      'react/jsx-no-bind': 'off',
      '@griffel/styles-file': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
    },
  },

  {
    files: TEST_FILES,
    rules: { 'react/jsx-no-bind': 'off', 'no-console': 'off', 'max-lines-per-function': 'off' },
  },
  {
    // Tests next to the code render literal text and query it by name: the no-UI-text and no-style rules are for
    // components. Imports, `.only` and the other rules still apply.
    files: ['src/**/*.test.{ts,tsx}'],
    rules: {
      'react/jsx-no-literals': 'off',
      'react/forbid-dom-props': 'off',
      'react/forbid-component-props': 'off',
      'no-restricted-syntax': ['error', newCodeSyntax[0]],
    },
  },
  {
    files: ['scripts/**', '.claude/**'],
    rules: { 'no-console': 'off' },
  },

  // Formatting is Prettier's job: switch off every rule that would fight it.
  prettier,
);
