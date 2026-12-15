# CI

Three workflows and one shared setup step.

| File | Runs | What |
|---|---|---|
| `workflows/check.yml` | every PR, every push to `main`, manual | All checks below, each its own job, in parallel |
| `workflows/tauri.yml` | PRs and pushes to `main` that touch `src-tauri/`, `package.json` or the lockfile | `cargo check` of the Rust shell for Android (aarch64); not required, since it doesn't run on every PR |
| `workflows/screenshots.yml` | manual, or the `update-screenshots` PR label | Regenerates visual baselines and commits them to the branch |
| `actions/setup/action.yml` | used by the jobs | Node from `.nvmrc`, pnpm from `package.json` via corepack, cached pnpm store, `pnpm install --frozen-lockfile` |

A new push to a PR cancels that PR's run still in progress, so only the latest commit is checked. Runs on
`main` are never cancelled.

## Which jobs a PR runs

A PR runs only the jobs its files need. The first job, `changes`, lists the files the PR changes and passes them to
`scripts/ci-affected.ts`, which decides. The run's summary page shows what it picked and why, file by file.

| The PR changes | Jobs that run |
|---|---|
| Only docs or editor config (`README.md` files outside `sample-data/`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, `.claude/`, `biome.json`) | `lint` |
| A screen or component only its own silo uses (`SILO_FILES` in the script), or that silo's spec | `lint`, `typecheck`, `unit`, `build`, that silo's e2e job plus `e2e (@shell)`, `visual` |
| Anything else: `lib/`, `sample-data/`, shared pieces such as `Page.tsx`, `settings.ts`, `Shell.tsx`, `routes.tsx`, `e2e/helpers.ts`, a new file | every job except `cargo check` |
| `src-tauri/` or `scripts/with-cargo.sh` | `lint`, `cargo check` |
| `test/` | `lint`, `typecheck`, `unit`, `build` |
| `e2e/visual/` | `lint`, `typecheck`, `unit`, `build`, `visual` |
| CI or toolchain (`check.yml`, `.github/actions/`, `package.json`, the lockfile, `.nvmrc`, the script itself) | everything |

Every e2e job runs `@shell` alongside the silo's own job because navigation crosses every screen. When in doubt the
script runs everything. `SILO_FILES` lists only files that nothing outside their silo imports (apart from `routes.tsx`
and `main.tsx`); `test/ci-affected.test.ts` scans the imports and fails if that stops being true, so a file that becomes
shared has to come off the list. A PR is checked with the script from `main`, so a change to the script takes effect
once it merges. That guards against mistakes, not a hostile PR: on `pull_request` the workflow file itself comes from
the PR, so review changes under `.github/` and `scripts/` with care.
Pushes to `main` and manual runs always run everything.

When a silo gets a new screen or component that only it uses, add it to `SILO_FILES` to get the faster run. `pnpm test` checks the script (`test/ci-affected.test.ts`). To see what a branch would run:
`git diff --name-only origin/main... | node scripts/ci-affected.ts`.

## Checks

| Check (job name) | What it catches | Run it locally |
|---|---|---|
| `lint` | Biome lint rules and formatting | `pnpm lint` and `pnpm format:check` (`pnpm format` fixes formatting; `pnpm exec biome ci` runs both like CI) |
| `typecheck` | Type errors | `pnpm typecheck` |
| `unit` | Vitest unit tests in `test/` | `pnpm test` |
| `build` | Vite production build | `pnpm build` |
| `e2e (@train)` … `e2e (@results)` | One silo's end-to-end tests: `@train`, `@shell`, `@profile`, `@library`, `@splits`, `@first-run`, `@results` | `pnpm e2e --grep @train` (any tag) |
| `e2e (untagged)` | Any e2e test without one of those tags, so a new spec is never skipped | `pnpm e2e --grep-invert "@train\|@shell\|@profile\|@library\|@splits\|@first-run\|@results"` |
| `visual` | Screenshots against the baselines, in `mcr.microsoft.com/playwright:v1.63.0-noble` | `pnpm visual`; matches CI only inside that image (see below) |
| `cargo check` | The Rust shell in `src-tauri` compiles for desktop Linux | `pnpm build && cd src-tauri && cargo check` |
| `all checks passed` | Green only when every job the PR needs passed (see above) | — |

Before pushing: `pnpm exec biome ci && pnpm check && pnpm build && pnpm e2e`.

When a job fails, the PR shows the failing line as an annotation (lint, e2e, visual), and failed e2e and visual jobs
upload their Playwright report as an artifact (`e2e-results-<silo>`, `visual-report`) on the run's summary page. The
visual report has the expected, actual and diff image for each screen.

### Lint and formatting

Biome (`biome.json`) runs its recommended rules plus the React hooks rules. It is not ESLint because
typescript-eslint does not support TypeScript 7 yet.

The config starts from what passes on today's code, so nobody had to fix other silos' files:

- **Rules turned off** under `linter.rules` are ones today's code breaks (for example `useExhaustiveDependencies`,
  `noNonNullAssertion`, a few a11y rules). `useHookAtTopLevel` is on. When a silo cleans up its files, turn a rule
  back on for those files with an `overrides` entry, or for everyone once the whole codebase passes.
- **Files not yet formatted** are listed as `!path` under `formatter.includes`. Every other file, including every
  new file, must be formatted. To adopt a file: `pnpm exec biome format --write <file>`, then delete its line.
  Markdown is not formatted.

## e2e tests and silo tags

Each silo's spec tags its `describe` with its silo (`{ tag: "@train" }`), and the `e2e` job runs one matrix entry
per tag, so a red job names the silo. A spec with none of the tags runs in `e2e (untagged)`. To give a new silo its
own job, add its tag to `matrix.silo` and to `SILOS` in `check.yml`.

The e2e and visual jobs run in `mcr.microsoft.com/playwright:v1.63.0-noble`, which ships Chromium and its system
libraries, so nothing is downloaded or apt-installed per run (the image is the browser cache). When `@playwright/test`
is bumped, bump the image tag in `check.yml` and `screenshots.yml` to the same version. The containers run with
`--init` so the Vite dev server Playwright starts is reaped when it exits; without it the second Playwright run in a job
finds the old server's PID in Vite's lock and refuses to start.

## Updating screenshots

Baselines must be made in the Playwright image the `visual` job uses; fonts render differently on a Mac. To accept
an intended visual change on a PR:

- **Actions > update screenshots > Run workflow**, choose the PR's branch under "Use workflow from", or
  `gh workflow run "update screenshots" --ref <branch>`; or
- add the label **update-screenshots** to the PR.

The manual run uses the branch's own copy of `screenshots.yml`, so a branch made before the manual trigger
reached `main` fails with "does not have a workflow_dispatch trigger": merge `main` into it first, or use the label.

It regenerates every baseline in the image, compares once more, commits to the branch as `github-actions[bot]` and
removes the label. It refuses to run on `main` and on forks. GitHub does not start `check` for that bot push; the
next push to the branch does (or run `check` by hand from Actions). Review the new images in the PR diff.

## Branch protection for `main` (Paul)

Settings > Branches > Add branch ruleset (or classic rule) for `main`: require a pull request, require status
checks to pass, require branches to be up to date, and require **one** check from the `check` workflow:

```
all checks passed
```

It is green only when `changes` ran and every job it picked passed; a job the PR doesn't need is skipped, which
counts as passed. Don't require individual jobs such as `e2e (@train)`: a PR that doesn't need one never reports
it, so GitHub would wait for it forever.
