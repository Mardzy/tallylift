# Unit tests

[Vitest](https://vitest.dev) tests for [`lib/`](../lib/README.md): parsers, store, log writing and the plan engine.
They are pure: no browser, no clock (dates are passed in), and files come from `sample-data/` or memory.

| Command | What |
|---|---|
| `pnpm check` | Typecheck, then every unit test. Run before every push |
| `pnpm test` | Every unit test (`test/**/*.test.ts`) |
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

A silo adds its own files with its prefix (for example `test/store*` for silo 1, `test/units*` for silo 6) and leaves
`session.test.ts` to its current owners.

For the UI, see [end-to-end and visual tests](../e2e/README.md).
