# Code conventions

How TallyLift code is written. The short version is the Code rules in [AGENTS.md](../AGENTS.md#code-rules); this page
gives the reasons and examples. It follows [Fluent UI v9](https://github.com/microsoft/fluentui/tree/master/packages/react-components)'s
own conventions, adapted for an app instead of a published library. The cleanup that moves the old code to this shape
is epic [#41](https://github.com/Mardzy/tallylift/issues/41).

**These conventions beat existing code.** Follow them even where older code does not; fix older code you touch to match.

## Folders

```
src/
  app/          shell, routes, providers
  ui/           component library: generic, no domain words, no data, text only from props
  shared/       domain pieces used by two or more features (plan editor, onboarding), shared strings
  features/     one folder per feature: train, results, library, splits, first-run, profile, about, sync
  data/         where data comes from (DataFs, sources)
lib/            pure parsers, store and plan engine; no React
```

Imports point down: `app` → `features` → `shared` → `ui` → Fluent. A feature never imports another feature. Code two
features need moves down to `shared/` (domain) or `ui/` (generic) when the second one needs it, not before. ESLint and
`test/code-rules.test.ts` enforce this.

Each feature folder maps to one e2e job (`scripts/ci-affected.ts`, `FEATURE_DIRS`), so a PR inside one feature runs
only that feature's tests.

## Components: state hook, context, container, presentational

Fluent's `Menu` is the model: a state hook, a hook that builds the context value, a provider, and render components
that read from it ([Menu.tsx](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-menu/library/src/components/Menu/Menu.tsx),
[menuContext.ts](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-menu/library/src/contexts/menuContext.ts)).
For a screen called Wizard:

| File | Role |
| --- | --- |
| `useWizardState.ts` | All state and effects: TanStack Query reads and mutations, a `useReducer` over pure functions. The only place with `await`, store calls and `try`/`catch` |
| `useWizardContextValues.ts` | Picks and memoizes what the presentational components need |
| `wizardContext.ts` | `createContext(undefined)` from `@fluentui/react-context-selector`. Exports `WizardProvider` and `useWizardContext(selector)` |
| `WizardContainer.tsx` | Calls the two hooks and renders `<WizardProvider value={…}><Wizard /></WizardProvider>`. No other markup |
| `Wizard.tsx`, `steps/EditStep.tsx`, `SlotEditor.tsx` | Presentational: render from props and `useWizardContext(s => s.slot)` |

Why:

- **Testable.** Pure functions are tested with no DOM; the state hook with `renderHook` against the in-memory store;
  presentational components by rendering them inside a provider with a fake value.
- **No prop drilling.** A slot editor four levels down reads the one slice it needs. No prop passes through more than
  two levels.
- **No wasted renders.** With `react-context-selector`, a consumer re-renders only when its selected slice changes.

Rules for the context file, from Fluent's ESLint plugin: never export the context object (`ban-context-export`), and
create it with `undefined` (`no-context-default-value`). Unlike Fluent, the consumer hook throws outside its provider,
because an app component used outside its screen is a bug.

### Size

One component per file. A component file stays under about 150 lines and a function under 80 (ESLint). No `.map()`
inside a `.map()` in JSX: the inner item is its own component.

### React

`import * as React from 'react'` (Fluent's style). React 19 takes `ref` as a normal prop, so no `forwardRef`. Use
Fluent's `useEventCallback`, `useMergedRefs` and `useId` from `@fluentui/react-components` where they fit.

## Styles

Griffel, as Fluent writes it ([useButtonStyles.styles.ts](https://github.com/microsoft/fluentui/blob/master/packages/react-components/react-button/library/src/components/Button/useButtonStyles.styles.ts)):

```ts
// useStepperStyles.styles.ts
import { makeResetStyles, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { tapTarget } from '../tokens';

export const stepperClassNames = { root: 'tl-Stepper', value: 'tl-Stepper__value' };

const useRootBaseClassName = makeResetStyles({
  display: 'flex',
  alignItems: 'center',
  gap: tokens.spacingHorizontalS,
});

const useStyles = makeStyles({
  mirrored: { flexDirection: 'row-reverse' },
  value: { minWidth: tapTarget, textAlign: 'center', fontWeight: tokens.fontWeightSemibold },
});

export function useStepperStyles(props: { mirrored: boolean; className?: string }) {
  const base = useRootBaseClassName();
  const classes = useStyles();
  return {
    root: mergeClasses(stepperClassNames.root, base, props.mirrored && classes.mirrored, props.className),
    value: mergeClasses(stepperClassNames.value, classes.value),
  };
}
```

- No `style` props. The one exception is a continuous value, such as a bar's height in a chart: set a CSS custom
  property in `style` and read it in `makeStyles`, with an `eslint-disable-next-line` comment that says why.
- Modes (left-handed, selected, disabled) are classes joined with `mergeClasses`, never inline values.
- Every colour, spacing, font size and weight, radius, stroke, shadow and duration is a Fluent token. Find one with the
  `token-lookup` skill. A value with no token (48 px and 56 px tap targets, the bottom bar's height) is a named constant
  in `src/ui/tokens.ts`.
- `ui/` components handle `@media (forced-colors: active)` where colour carries meaning, and
  `@media (prefers-reduced-motion: reduce)` for any transition. High contrast matters on Windows, where Tauri runs in
  WebView2.
- The caller's `className` goes last in `mergeClasses`.

## Fluent components first

Before writing a component, use Fluent's: `Field` (label, hint and `validationMessage` around an input), `Body1`,
`Caption1` and the other typography components (not `fontSize` in a style), `Divider`, `MessageBar` (errors and
notices), `RadioGroup`, `SpinButton`, `Toaster` and `useToastController`, `Dialog`. Then `src/ui/`. Build a new
component only when neither has one.

## Text

No UI text in components. Every visible or announced string comes from the feature's `strings.ts`: text, `aria-label`,
`label`, `title`, `placeholder`, `hint`, `validationMessage`, toasts and errors.

```ts
// src/features/first-run/strings.ts
export const strings = {
  title: 'Build my split',
  stepOf: ({ step, of }: { step: number; of: number }) => `Step ${step} of ${of}`,
  moveUp: ({ name }: { name: string }) => `Move ${name} up`,
  exercises: ({ count }: { count: number }) => (count === 1 ? '1 exercise' : `${count} exercises`),
  planErrors: {
    noName: 'Every session needs a name',
    duplicateName: ({ name }: { name: string }) => `Two sessions are called "${name}"`,
  } satisfies Record<PlanErrorCode, unknown>,
};
```

- Values are strings, or functions taking one named-params object. That maps one to one onto an ICU message, so
  moving to i18n later turns `strings.moveUp({ name })` into `t('moveUp', { name })`.
- `lib/` returns error codes, never sentences, and the UI maps them with a `Record<Code, …>`, as Fluent's DatePicker
  does with `defaultDatePickerErrorStrings`.
- Strings shared by several features (Back, Next, Cancel, Remove) live in `src/shared/strings.ts`.
- `ui/` components have no strings: all text arrives through props.
- e2e specs keep the literal text on purpose, so a wording change shows up as a failing test.

ESLint reports text in JSX, text props and `showToast(…)` calls; `test/code-rules.test.ts` checks that every
`strings.ts` holds only strings and functions.

## Stories

Every `src/ui` component has a `<Name>.stories.tsx` next to it (Code rule 10): `title: 'ui/<Name>'`,
`tags: ['autodocs']`, a TSDoc comment on the component's props and on each story (autodocs prints them), and one story
per appearance and state, so the stories are what a reviewer, the docs site and an agent (`pnpm stories:run`, `pnpm stories:shots`) look at. Stories have no screenshot baselines: visual regression covers the app's screens only. Use
`src/ui/Button/Button.stories.tsx` as the shape, with a TSDoc comment on every story. Stories show sample text, so they are exempt from rule 3 (UI text); rules 1, 2 and 7
still apply. Run them with `pnpm storybook` ([docs/development.md](development.md#storybook)).

## State

| State | Where |
| --- | --- |
| Data-folder content (logs, program, profile, library) | TanStack Query: `useQuery` to read, `useMutation` plus `invalidateQueries` to write. Never copied into other state |
| One screen's working state (a draft, a form) | The screen's state hook (`useReducer` over pure functions) and its context |
| App settings, sync status | The small zustand stores in `settings.ts` and `data/github-sync.ts` (moving to `src/shared/` with the app foundation slice) |
| Feature flags | `src/shared/flags/` (see [Feature flags](#feature-flags)) |
| The store instance and data folder | `StoreProvider` in `src/app/`, read through `useStore()` in state hooks only |

`lib/store` stays the single source of truth for the data folder. No new global store without an issue that says why.

## Feature flags

Work lands on `main` in small PRs, so a screen can be half built there. Hide it behind a flag until it is ready,
instead of keeping a long-lived branch.

- **Define** the flag in `src/shared/flags/flags.ts` with its default (almost always `false`), the issue that owns it,
  the date it was added and a one-line description.
- **Read** it with `useFlag('name')` in components, or `isFlagOn('name')` outside React. Nothing else reads flags.
- **Gate a route** by adding `flag: 'name'` to its row in `src/routes.tsx`: while the flag is off, the link falls through
  as if the route didn't exist. **Gate a menu entry** with a `when` condition on its item in `src/features/more/moreItems.ts`.
- **Turn it on** for one device at `#/more/settings/developer` (Settings > Feature flags, not linked from any menu).
  The choice is saved in `localStorage` under `tallylift.flags` (a zustand store, like settings). In e2e, set it before
  the page loads: `page.addInitScript(() => localStorage.setItem('tallylift.flags', JSON.stringify({ state: { overrides: { name: true } }, version: 1 })))`.
- **Remove** the flag, its checks and any `flag:` entries in the PR that ships the feature. `pnpm flags` lists flags
  older than 60 days; CI shows the same list as warnings on the lint job, and never fails on it.

## Tests

| What | Where | How |
| --- | --- | --- |
| Pure functions | Next to the code: `planEdits.test.ts` | Vitest, no DOM |
| State hooks | Next to the code: `useWizardState.test.ts(x)` | `renderHook` from React Testing Library, in-memory store (`lib/store/memory-fs.ts`), no mocks |
| Components | Next to the code: `Stepper.test.tsx` | `render` from React Testing Library, queried by role and accessible name |
| `lib/` | `test/` | Vitest, no DOM |
| Screens end to end, visuals | `e2e/` | Playwright, by e2e tag |

`.tsx` tests run in happy-dom, `.ts` tests in Node (`vite.config.ts`).

## Security

Three rules. Each says why and where the code already follows it.

1. **Keys and tokens live only in the secret store.** The GitHub token and the Anthropic key are read and written
   through `src/shared/secrets` (Android Keystore in the app). They never appear in source, logs, error messages, the
   data folder (it syncs to GitHub) or test fixtures. No Anthropic key or GitHub data token goes in CI secrets (the
   agent loop runs as threads, not as Actions); the only CI secrets are the Android signing keystore values in
   `release.yml`. One temporary exception: a key saved by an older build stays in `localStorage` while the secret store fails, until it can
   move; a key typed now never goes there (`keepLegacyKey` in `src/shared/coach/useCoachStore.ts`). Why: anything in the repo or the data
   folder is copied to GitHub, and the WebView can read whatever sits in `localStorage`. Followed by:
   `lib/store/github-api.ts` builds its error text without the token; [secret storage](native/secret-storage.md).
   Checked by: `no-console` (ESLint error) for logging; the rest, such as a token in a thrown message, is judgement in
   review.
2. **Data from outside is checked when it is read.** Synced files, GitHub and release responses, and the AI coach's
   tool input are parsed against a schema (zod) or guard before use; a value that doesn't fit is refused or held, and
   its shape is never assumed. A link taken from a response is used only if it starts with a URL we expect. Why: a
   synced file or a reply can be wrong, cut short or written by someone else. Followed by: `lib/commands/define.ts`
   (`parseInput`), `lib/store/sync-guards.ts`, `lib/releases/checkForUpdate.ts`
   (releases link only to this repository's page); [GitHub sync](github-sync.md#checks-on-coach-data-from-the-storage-deep-dive).
3. **The WebView talks only to the hosts the app calls.** The content security policy in `src-tauri/tauri.conf.json`
   allows scripts from the app only (no inline, no `eval`) and connections only to GitHub and Anthropic. Adding a host
   or a script source is a change to that policy and to `test/csp.test.ts`, with the reason in
   [docs/native/csp.md](native/csp.md), and the repository owner approves it. Why: the secret store
   has no per-key scope, so keeping foreign scripts out is what protects the keys. Followed by: `test/csp.test.ts`. A change to the allowed hosts or to the Android manifest permissions also changes what the privacy and Health and safety wording may say, so review that wording in the same PR ([privacy text](../README.md#privacy)). A new update path changes the app text, `docs/privacy.md`, `docs/install.md` and `SECURITY.md` in one PR (the test pins only the first two). Never write "verified safe" about an update: the `.sha256` beside the APK only detects a damaged download, and the signing-key check Android enforces is the real protection.

## Guard rails

Every Code rule ([AGENTS.md](../AGENTS.md#code-rules)) and convention on this page that a tool can check, and what
checks it. Lint rules apply to `src/app`, `src/ui`, `src/shared` and `src/features` in full, and the general ones to every other file ([`eslint.config.js`](../eslint.config.js)); a report names the rule, and the `tallylift/*` rules are in
[`eslint-rules/tallylift.js`](../eslint-rules/tallylift.js). [`test/code-rules.test.ts`](../test/code-rules.test.ts)
feeds each lint rule below code that breaks it, so a rule that stops firing fails `pnpm test`.

| Rule | Checked by |
| --- | --- |
| 1. No `style` props | ESLint `react/forbid-dom-props`, `react/forbid-component-props` |
| 1. `makeStyles` only in a `use<Name>Styles.styles.ts` file | ESLint `@griffel/styles-file`, `@griffel/hook-naming` |
| 1. The caller's `className` last in `mergeClasses` | ESLint `tallylift/class-name-last` |
| 2. Tokens only: no hex, `rgb()`, `px`, `rem`, `em`, `ms` or bare numbers in styles files | ESLint `no-restricted-syntax` in `*.styles.ts` |
| 3. No UI text in components: JSX text, text props, `showToast(…)` | ESLint `react/jsx-no-literals`, `no-restricted-syntax` |
| 3. `strings.ts` holds only strings and functions of one named-params object | `test/code-rules.test.ts` |
| 3. `ui/` has no strings | ESLint `no-restricted-imports` in `src/ui` |
| 4. Fluent components first: no raw `button`, `input`, `select`, `textarea`, `dialog`, `a`, `label`, `progress` | ESLint `react/forbid-elements` |
| 5. `await`, `try`/`catch`, `useStore()` and `lib/store` imports only in `use<Screen>State` | ESLint `tallylift/state-in-state-hooks` |
| 5. Context from `@fluentui/react-context-selector`, created with `undefined`, never exported | ESLint `no-restricted-properties` (`React.createContext`, `React.useContext`), `@fluentui/no-context-default-value`, `@fluentui/ban-context-export` |
| 6. One component per file | ESLint `react/no-multi-comp` |
| 6. Component files under 150 lines, functions under 80 | ESLint `max-lines` (`.tsx`), `max-lines-per-function` |
| 6. No `.map()` inside a `.map()` in JSX | ESLint `tallylift/no-nested-map` |
| 7. Imports point down | ESLint `no-restricted-imports` per folder |
| 7. A feature never imports another feature | `test/code-rules.test.ts` |
| 8. No new global store: `zustand` only in the stores listed in `STORE_FILES` | ESLint `tallylift/no-new-store` |
| 8. Browser storage (`localStorage`, `sessionStorage`, `indexedDB`) only in those stores | ESLint `tallylift/storage-in-stores` |
| 9. Pure functions and hooks each have a test next to them | `test/code-rules.test.ts` |
| 9. No `forwardRef`; `import * as React` | ESLint `no-restricted-properties`, `no-restricted-syntax` |
| React hooks, accessibility, async mistakes | ESLint `react-hooks/*`, `jsx-a11y/*`, `@typescript-eslint/no-floating-promises`, `no-misused-promises` |
| Flags read with `useFlag` / `isFlagOn` only | ESLint `tallylift/flags-through-hooks` |
| Every flag has an owner issue and a date; old flags listed | `src/shared/flags/flags.test.ts`; `scripts/flags.ts` (`pnpm flags`), on each CI run's summary page |
| 10. Every `src/ui` component has a story with `autodocs` | `test/stories-coverage.test.ts` |
| Stories exempt from rule 3 only | ESLint override for `*.stories.tsx` in `eslint.config.js` |
| Security 1. No `console` calls | ESLint `no-console` |
| Security 3. The content security policy allows only the listed sources | `test/csp.test.ts` |
| Formatting | Prettier (`pnpm format:check`) |
| A PR changes only its issue's Scope | `issue scope` check (`scripts/scope-check.ts`, `.github/workflows/scope.yml`): warns today |
| Size and style metrics | `scripts/code-metrics.ts`, on each CI run's summary page |
| Merging | The `Main` ruleset requires a PR and passing checks |
| While an agent writes | `.claude/hooks/lint-edited.mjs` lints each edited file and returns the errors |
| Starting a component | The `new-component`, `token-lookup` and `lint-check` skills in `.claude/skills/` |

Forms rules wait on [#58](https://github.com/Mardzy/tallylift/issues/58) and get a check when it lands. A rule needs
an exception only with an `eslint-disable-next-line` comment that says why, as with the chart's custom property above.

Everything else (where a split between container and presentational falls, when to promote to `ui/`, which Fluent
component fits) is judgement, made in review against this page.
