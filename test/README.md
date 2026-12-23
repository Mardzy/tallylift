# Unit tests

[Vitest](https://vitest.dev) tests for [`lib/`](../lib/README.md): parsers, store, log writing and the plan engine.
They are pure: no browser, no clock (dates are passed in), and files come from `sample-data/` or memory.

Tests for new code live **next to the code** in `src/` and `lib/` (for example `lib/commands/`) ([conventions](../docs/conventions.md#tests)): pure functions
in `<name>.test.ts`, hooks and components in `<name>.test.tsx`. `.tsx` tests run in happy-dom with React Testing Library
(`render`, `renderHook`); `.ts` tests run in Node. `test/dom-env.test.tsx` proves that setup works.

| Command | What |
|---|---|
| `pnpm check` | Typecheck, then every unit test. Run before every push |
| `pnpm test` | Every unit test (`test/` and the tests next to the code in `src/` and `lib/`) |
| `pnpm test test/plan*` | One silo's tests: name files with the silo's prefix and pass it |
| `pnpm test test/session.test.ts -t "<name>"` | One file, only tests whose name matches |

## Files

| File | Silo | Covers |
|---|---|---|
| `session.test.ts` | shared | Parsers, session builder, log-a-set, program and exercise edits, the API |
| `plan-rotation.test.ts` | 2 | Every split the builder offers comes round in the right order |
| `plan-next-up.test.ts` | 2 | What comes next after a finished, skipped, one-off or never-logged day |
| `plan-validation.test.ts` | 2 | The wizard's plan checks before a split is written |
| `plan-helpers.ts` | 2 | Shared helpers for the `plan-*` tests |
| `code-rules.test.ts` | 0 | A feature never imports another; every `strings.ts` holds only strings and functions |
| `code-metrics.test.ts` | 0 | The size and style counts on CI's summary page |
| `stories-render.test.tsx` | 0 | Every story under `src/` renders (Storybook portable stories in happy-dom: a smoke test, no layout or CSS, play functions not run) |
| `dom-env.test.tsx` | 0 | React Testing Library and happy-dom work |

A silo adds its own files with its prefix (for example `test/store*` for silo 1, `test/units*` for silo 6) and leaves
`session.test.ts` to its current owners.

For the UI, see [end-to-end and visual tests](../e2e/README.md).
