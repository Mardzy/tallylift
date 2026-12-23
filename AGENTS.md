# TallyLift

A training log app (Tauri 2, React, Fluent UI v9) that reads and writes the coach plugin's markdown data folder.
This file is a map, not a manual: follow the links, read the code, and decide how to work.

## Where to look

| Need | Look in |
|---|---|
| What the app is | [README.md](README.md) |
| Quick start, doc index | [docs/development.md](docs/development.md) |
| Silos, which files each owns, issues, branch and PR flow, what done means | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Open work | GitHub issues, by label: `silo:*`, `type:*`, `agent-ready`, `blocked` |
| Data folder and file formats | [docs/data-format.md](docs/data-format.md), [lib/store/CONTRACT.md](lib/store/CONTRACT.md) |
| Parsers, store, plan engine | [lib/README.md](lib/README.md) |
| Screens and routes | [src/README.md](src/README.md) |
| Unit tests | [test/README.md](test/README.md) |
| How to write code: components, styles, text, state, tests | [docs/conventions.md](docs/conventions.md) |
| End-to-end and visual tests | [e2e/README.md](e2e/README.md) |
| Desktop and Android | [src-tauri/README.md](src-tauri/README.md) |
| CI jobs and how to run each one locally | [docs/ci.md](docs/ci.md) |
| Component stories, theme, design docs | [docs/development.md](docs/development.md#storybook) (`pnpm storybook`) |
| Commands | `package.json` scripts |

## Code rules

These rules are the source of truth, not existing code. Files outside `src/app`, `src/ui`, `src/shared` and
`src/features` are legacy being replaced ([#41](https://github.com/Mardzy/tallylift/issues/41)): never copy them. Breaking
a rule is a defect, not a style nit, and reviewers report it. Reasons and examples: [docs/conventions.md](docs/conventions.md).

1. **No inline styles.** Styles live in `use<Name>Styles.styles.ts` (`makeResetStyles` for the base, `makeStyles` for
   variants), joined with `mergeClasses`, the caller's `className` last. Modes such as left-handed are classes.
2. **Tokens only.** Every colour, spacing, font size and weight, radius, stroke, shadow and duration is a Fluent token
   (the `token-lookup` skill finds it). A value with no token is a named constant in `src/ui/tokens.ts`.
3. **No UI text in components.** Every visible or announced string comes from the feature's `strings.ts`; text with
   values is a function taking named params. `lib/` returns codes, never sentences.
4. **Fluent components first** (`Field`, `Body1`, `Divider`, `MessageBar`, `RadioGroup`, `SpinButton`, `Toaster`), then
   `src/ui/`. Build a new component only when neither has one.
5. **State hook, context, container, presentational.** `use<Screen>State` holds every `await`, store call and
   `try`/`catch`; a `react-context-selector` provider passes state down; presentational components read
   `use<Screen>Context(selector)` and only render. No prop passes through more than two levels.
6. **Small.** One component per file, component files under ~150 lines, functions under 80, no `.map()` inside a
   `.map()` in JSX.
7. **Imports point down:** `app` → `features` → `shared` → `ui` → Fluent. A feature never imports another feature.
8. **Data-folder content only through TanStack Query.** No new global store without an issue.
9. **Logic in pure functions and hooks, each with a test next to it.** React 19: `ref` is a prop, no `forwardRef`.
10. **A story for every `src/ui` component.** A new or changed `src/ui` component has a `<Name>.stories.tsx` with
    `tags: ['autodocs']` and a TSDoc comment on the component and on each story. The coverage unit test fails without the file or the tag; reviewers check the TSDoc.
11. **Security.** Keys and tokens only in the secret store, never in source, logs, errors, the data folder or fixtures;
    outside data is validated when read; the CSP stays closed. Checked in part by `no-console` and `test/csp.test.ts`, the rest
    in review: [docs/conventions.md](docs/conventions.md#security).

Start a component with the `new-component` skill. ESLint enforces rules 1, 2, 3, 6 and 7 on new code (stories are exempt from rule 3 only), `test/stories-coverage.test.ts` enforces rule 10, an edit hook
lints each file as you write it, and `pnpm lint` must pass before a PR.

## Checking your work

CI is the bar. Every job has a local command in [docs/ci.md](docs/ci.md#checks); one silo's e2e is
`pnpm e2e --grep @<tag>` (tags in [e2e/README.md](e2e/README.md#specs-by-silo)).

## Boundaries

- No real training data in this repo: [Sample data](docs/data-format.md#sample-data).
- Stay inside your issue's Scope. Anything another silo needs goes on that silo's issue.
- A UI change's PR embeds before and after screenshots, and visual baselines change only through the
  `update screenshots` workflow: [CONTRIBUTING.md](CONTRIBUTING.md#how-to-work-an-issue). A PR is gated on the phone
  size only and updates only phone baselines; never refresh the other sizes inside a feature PR.
- The data format is shared with the coach plugin: changes follow [lib/store/CONTRACT.md](lib/store/CONTRACT.md).
