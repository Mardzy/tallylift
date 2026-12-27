// ESLint flat config. It follows Fluent UI v9's own config (@fluentui/eslint-plugin's flat/react in
// microsoft/fluentui) and adds the TallyLift rules from the cleanup plan. See docs/ci.md#lint-and-formatting.
//
// Two levels:
// - New code: src/app, src/ui, src/shared and src/features pass every rule below, including TallyLift's own.
// - Everything else (lib/, e2e/, test/, scripts/ and the few files left directly in src/) passes the general rules
//   but not the UI-only ones.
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
import tallylift from './eslint-rules/tallylift.js';

const NEW_CODE = ['src/app/**', 'src/ui/**', 'src/shared/**', 'src/features/**'];
const TEST_FILES = ['test/**', 'e2e/**', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'];
/** Code rule 5: the screen state hooks, the only place with `await`, store calls and `try`/`catch`. */
const STATE_HOOKS = NEW_CODE.map(dir => `${dir.replace('/**', '')}/**/use*State.{ts,tsx}`);
/** The app's data-folder plumbing (#101): opens a folder's file system and watches its writes, for useStoreProviderState. */
const FS_PLUMBING = ['src/app/dataFolder.ts', 'src/app/watchWrites.ts'];
/**
 * Code rule 8: the global stores that may use zustand and localStorage. No new one without an issue that says why
 * (docs/conventions.md#state); add it here in that issue's PR.
 */
const STORE_FILES = [
  'src/shared/flags/useFlagsStore.ts',
  'src/shared/storage/**',
  // Secrets: localStorage only in the browser build's fallback store (#314).
  'src/shared/secrets/browserSecretStore.ts',
  // App foundation (#101): the stores read through src/settings.ts and src/data/github-sync.ts.
  'src/shared/settings/useSettingsStore.ts',
  'src/shared/onboarding/useOnboardingStore.ts',
  'src/shared/sync/useSyncStore.ts',
  // The AI coach's API key, model and About flag, on the device only (#127).
  'src/shared/coach/useCoachStore.ts',
  // The data folder's path and the browser demo's files live in localStorage, as they did in Shell.tsx.
  'src/app/dataFolder.ts',
];
/** Feature flags are read with useFlag/isFlagOn; only the flags module and the developer screen touch the store. */
const FLAG_OWNERS = ['src/shared/flags/**', 'src/features/developer/**'];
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
  { selector: 'Literal[value=/\\d(px|r?em|m?s)\\b/]', message: RAW },
  { selector: 'Property > Literal[raw=/^\\d+(\\.\\d+)?$/]', message: RAW },
];
/** Code rule 6: no `.map()` inside a `.map()` in JSX: the inner item is its own component. */
// Any `.map()` inside another in a component file: around JSX, in a fragment, or straight in the outer callback.
// Logic that nests maps belongs in a .ts file.
const NESTED_MAP = 'CallExpression[callee.property.name="map"] CallExpression[callee.property.name="map"]';
/** An import, or an export from another module. */
const FROM_MODULE = ':matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration)';
const RULE5 = 'Only the use<Screen>State hook has await, store calls and try/catch (Code rule 5).';
const RULE8_STORE =
  'No new global store without an issue: data-folder content goes through the state hook (Code rule 8).';
const RULE8_STORAGE = 'Only a store in STORE_FILES (eslint.config.js) reads or writes browser storage (Code rule 8).';
const tallyliftRules = {
  'tallylift/class-name-last': 'error',
  'tallylift/state-in-state-hooks': [
    'error',
    { selector: 'AwaitExpression', message: RULE5 },
    { selector: 'TryStatement', message: RULE5 },
    { selector: "CallExpression[callee.name='useStore']", message: RULE5 },
    { selector: `${FROM_MODULE}[source.value=/\\blib.store\\b/]`, message: RULE5 },
  ],
  'tallylift/no-new-store': ['error', { selector: `${FROM_MODULE}[source.value=/^zustand\\b/]`, message: RULE8_STORE }],
  'tallylift/storage-in-stores': [
    'error',
    { selector: 'Identifier[name=/^(localStorage|sessionStorage|indexedDB)$/]', message: RULE8_STORAGE },
  ],
  'tallylift/flags-through-hooks': [
    'error',
    {
      selector: 'ImportSpecifier[imported.name=/^(useFlagsStore|setFlag)$/]',
      message: "Read a flag with useFlag('name') or isFlagOn('name') (docs/conventions.md#feature-flags).",
    },
  ],
};
/** Code rule 4: Fluent's components, not raw controls. */
const FLUENT_FIRST = ['button', 'input', 'select', 'textarea', 'dialog', 'a', 'label', 'progress'].map(element => ({
  element,
  message: `Use Fluent's component instead of <${element}> (Code rule 4).`,
}));
const NO_STYLE = { propName: 'style', message: 'Style with makeStyles in a use<Name>Styles.styles.ts file.' };
const newCodeRules = {
  '@fluentui/ban-context-export': 'error',
  '@fluentui/no-context-default-value': ['error', { imports: ['react', '@fluentui/react-context-selector'] }],
  'no-restricted-syntax': ['error', ...newCodeSyntax],
  // Replaces the core rule's list for new code, so it repeats the .only bans.
  'no-restricted-properties': [
    'error',
    { object: 'React', property: 'forwardRef', message: 'React 19 takes ref as a prop: no forwardRef (Code rule 9).' },
    ...['createContext', 'useContext'].map(property => ({
      object: 'React',
      property,
      message: 'Use createContext and useContextSelector from @fluentui/react-context-selector (Code rule 5).',
    })),
    { object: 'describe', property: 'only', message: 'describe.only should only be used during test development' },
    { object: 'it', property: 'only', message: 'it.only should only be used during test development' },
    { object: 'test', property: 'only', message: 'test.only should only be used during test development' },
  ],
  'react/forbid-dom-props': ['error', { forbid: [NO_STYLE] }],
  'react/forbid-component-props': ['error', { forbid: [NO_STYLE] }],
  'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }],
  'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
  'react/no-multi-comp': 'error',
  'react/forbid-elements': ['error', { forbid: FLUENT_FIRST }],
  ...tallyliftRules,
};
/** Code rule 6: a component file stays under about 150 lines. */
const MAX_COMPONENT_LINES = ['error', { max: 150, skipBlankLines: true, skipComments: true }];

/**
 * The path plugin's directory functions are sync commands that wait on Kotlin under Tauri's plugin-store lock, which
 * freezes Android (#830). `join`, `dirname` and the other string functions are fine.
 */
const noPathDirs = {
  name: '@tauri-apps/api/path',
  importNames: [
    ...[
      ...['appCache', 'appConfig', 'appData', 'appLocalData', 'appLog', 'audio', 'cache', 'config', 'data', 'desktop'],
      ...[
        'document',
        'download',
        'executable',
        'font',
        'home',
        'localData',
        'picture',
        'public',
        'resource',
        'runtime',
      ],
      ...['temp', 'template', 'video', 'getExternalFiles'],
    ].map(folder => `${folder}Dir`),
    'resolveResource',
  ],
  message:
    "Import appDataDir from src/data/appDataDir.ts: the path plugin's folder functions can freeze Android (#830).",
};
/** The same functions reached through the package root's `path` namespace. */
const noPathNamespace = {
  name: '@tauri-apps/api',
  importNames: ['path'],
  message: "Import join or dirname from '@tauri-apps/api/path', and appDataDir from src/data/appDataDir.ts (#830).",
};
const NO_PATHS = [noPathDirs, noPathNamespace];

/**
 * Boundaries between the new folders: imports point down. That a feature never imports another feature is checked
 * by the boundary unit test, since a relative path alone can't tell which feature it lands in.
 */
const boundary = (...patterns) => ['error', { paths: NO_PATHS, patterns }];
const noFeatures = { group: ['**/features/**'], message: "Only a feature's own files and app/ import a feature." };
const noApp = { group: ['**/app/**'], message: 'Nothing imports app/.' };
const noFluentButton = {
  group: ['@fluentui/react-components'],
  importNames: ['Button'],
  message: "Import Button from 'src/ui': one 48 px height for every button.",
};
const noShared = { group: ['**/shared/**'], message: 'ui/ is generic: it never imports shared/.' };
const noData = { group: ['**/data/**', '**/lib/**'], message: 'ui/ takes everything as props: no data access.' };
const noStrings = {
  group: ['**/strings', '**/strings.ts'],
  message: 'ui/ has no strings: text arrives through props.',
};

export default defineConfig(
  globalIgnores([
    'dist/**',
    'storybook-static/**',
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
      tallylift,
    },
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    settings: { react: { version: 'detect' } },
    rules: { ...jsxA11y.flatConfigs.recommended.rules, ...fluentReactRules },
  },

  // The boundary blocks below replace this rule for their folders, so boundary() carries NO_PATHS too.
  { files: ['**/*.{ts,tsx}'], rules: { 'no-restricted-imports': ['error', { paths: NO_PATHS }] } },

  { files: NEW_CODE, rules: newCodeRules },
  {
    files: NEW_CODE.map(dir => `${dir}/*.tsx`),
    rules: {
      'max-lines': MAX_COMPONENT_LINES,
      'tallylift/no-nested-map': [
        'error',
        { selector: NESTED_MAP, message: 'Make the inner item its own component (Code rule 6).' },
      ],
    },
  },
  { files: [...STATE_HOOKS, ...FS_PLUMBING], rules: { 'tallylift/state-in-state-hooks': 'off' } },
  { files: STORE_FILES, rules: { 'tallylift/no-new-store': 'off', 'tallylift/storage-in-stores': 'off' } },
  { files: FLAG_OWNERS, rules: { 'tallylift/flags-through-hooks': 'off' } },
  {
    files: ['src/ui/**'],
    rules: { 'no-restricted-imports': boundary(noFeatures, noApp, noShared, noData, noStrings) },
  },
  { files: ['src/shared/**'], rules: { 'no-restricted-imports': boundary(noFeatures, noApp, noFluentButton) } },
  { files: ['src/features/**'], rules: { 'no-restricted-imports': boundary(noApp, noFluentButton) } },
  // ToastContent wraps Fluent's ToastTrigger, so it keeps Fluent's Button until it moves to src/ui's Button.
  {
    files: ['src/app/**'],
    ignores: ['src/app/ToastContent.tsx'],
    rules: { 'no-restricted-imports': boundary(noFluentButton) },
  },
  {
    // Raw values in styles files of new code.
    files: NEW_CODE.map(dir => `${dir}/*.styles.ts`),
    rules: { 'no-restricted-syntax': ['error', ...newCodeSyntax, ...rawValueSyntax] },
  },

  {
    // Stories show a component with sample text, so rule 3 (UI text) is off. Rules 1 (no style props), 2 (tokens
    // only, which lives in `*.styles.ts`, not in stories) and 7 (imports point down) stay. `*.mdx` pages are not linted at all (no MDX parser is configured), so they
    // need no entry; listing them here would make ESLint pick them up without the plugins.
    files: ['**/*.stories.{ts,tsx}'],
    rules: {
      'react/jsx-no-literals': 'off',
      'no-restricted-syntax': ['error', newCodeSyntax[0]],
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
      'max-lines': 'off',
      'react/no-multi-comp': 'off',
      'react/forbid-elements': 'off',
      'tallylift/state-in-state-hooks': 'off',
      'tallylift/no-new-store': 'off',
      'tallylift/storage-in-stores': 'off',
      'tallylift/flags-through-hooks': 'off',
      'tallylift/no-nested-map': 'off',
    },
  },
  {
    files: ['scripts/**', '.claude/**'],
    rules: { 'no-console': 'off' },
  },

  // Formatting is Prettier's job: switch off every rule that would fight it.
  prettier,
);
