# CI

Four workflows and one shared setup step.

| File | Runs | What |
|---|---|---|
| `workflows/check.yml` | every PR, every push to `main`, manual | All checks below, each its own job, in parallel |
| `workflows/tauri.yml` | PRs and pushes to `main` that touch `src-tauri/`, `package.json` or the lockfile | `cargo check` of the Rust shell for Android (aarch64); not required, since it doesn't run on every PR |
| `workflows/auto-revert.yml` | when a `check` run on a push to `main` fails | Re-runs the failed jobs once; if they fail again, opens a PR that reverts that commit (see [When main goes red](#when-main-goes-red)) |
| `workflows/screenshots.yml` | manual, or the `update-screenshots` PR label | Regenerates visual baselines and commits them to the branch |
| `actions/setup/action.yml` | used by the jobs | Node from `.nvmrc`, pnpm from `package.json` via corepack, cached pnpm store, `pnpm install --frozen-lockfile` |

A new push to a PR cancels that PR's run still in progress, so only the latest commit is checked. Runs on
`main` are never cancelled.

## Which jobs a PR runs

A PR runs only the jobs its files need. The first job, `changes`, lists the files the PR changes and passes them to
`scripts/ci-affected.ts`, which decides. The run's summary page shows what it picked and why, file by file.
`smoke` isn't picked: it runs on every PR, whatever the PR changes, on top of the jobs below.

| The PR changes | Jobs that run |
|---|---|
| Only docs or editor config (`README.md` files outside `sample-data/`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, `.claude/`, `eslint.config.js`, `eslint-rules/`, `prettier.config.js`, `.prettierignore`) | `lint` |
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

New code needs no list: a file under `src/features/<name>/` runs that feature's e2e job (`FEATURE_DIRS` in the script),
and a test next to the code (`src/**/*.test.ts(x)`) runs typecheck, unit and build only. For a legacy screen or
component that only one silo uses, add it to `SILO_FILES` to get the faster run. `pnpm test` checks the script (`test/ci-affected.test.ts`). To see what a branch would run:
`git diff --name-only origin/main... | node scripts/ci-affected.ts`.

## Checks

| Check (job name) | What it catches | Run it locally |
|---|---|---|
| `lint` | ESLint rules and Prettier formatting. Also writes the size and style metrics for `src/` (`scripts/code-metrics.ts`) to the run's summary page | `pnpm lint` and `pnpm format:check` (`pnpm format` fixes formatting, `pnpm lint --fix` fixes what ESLint can) |
| `typecheck` | Type errors | `pnpm typecheck` |
| `unit` | Vitest tests in `test/` and next to the code in `src/` | `pnpm test` |
| `build` | Vite production build | `pnpm build` |
| `e2e (@train)` … `e2e (@results)` | One silo's end-to-end tests: `@train`, `@shell`, `@profile`, `@library`, `@splits`, `@first-run`, `@results` | `pnpm e2e --grep @train` (any tag) |
| `smoke` | The core journey on every PR, even a docs-only one: open the demo, log a set, it shows as logged and survives a reload (`e2e/smoke.spec.ts`, `@smoke`) | `pnpm e2e --grep @smoke` |
| `e2e (untagged)` | Any e2e test without one of those tags or `@smoke`, so a new spec is never skipped | `pnpm e2e --grep-invert "@train\|@shell\|@profile\|@library\|@splits\|@first-run\|@results"` |
| `visual (phone)` … `visual (wide)` | One form factor's screenshots against its baselines, in `mcr.microsoft.com/playwright:v1.63.0-noble` | `pnpm exec playwright test --project=visual-phone` (any size), or `pnpm visual` for all; matches CI only inside that image (see below) |
| `cargo check` | The Rust shell in `src-tauri` compiles for desktop Linux | `pnpm build && cd src-tauri && cargo check` |
| `ci` | Waits for every job above and fails if one failed or was cancelled (a skipped job is fine). The one check to require | runs on GitHub only |

Before pushing: `pnpm lint && pnpm format:check && pnpm check && pnpm build && pnpm e2e`.

When a job fails, the PR shows the failing line as an annotation (lint, e2e, visual), and failed e2e and visual jobs
upload their Playwright report as an artifact (`e2e-results-<silo>`, `visual-report-<size>`) on the run's summary page. The
visual report has the expected, actual and diff image for each screen.

### Lint and formatting

ESLint (`eslint.config.js`, flat config) and Prettier (`prettier.config.js`), the same tools and settings Fluent UI
v9 uses. The ESLint config follows Fluent's own (`@fluentui/eslint-plugin`'s `flat/react` in microsoft/fluentui):
its core rules, `typescript-eslint` with type information (`no-floating-promises`, `no-deprecated`,
`consistent-type-imports`), `react`, `react-hooks` with the React Compiler rules, `jsx-a11y`, and
`@griffel/eslint-plugin`. Fluent's `ban-context-export` and `no-context-default-value` are copied into
`eslint-rules/fluentui.js`, because Fluent's plugin is private to its monorepo and the npm copy is for ESLint 8.
Prettier uses Fluent's settings: 120 columns, single quotes, trailing commas, `x => x` arrows.

Two levels, set once:

- **New code** in `src/app/`, `src/ui/`, `src/shared/` and `src/features/` passes every rule from day one, including
  TallyLift's own: no `style` props, no text in JSX or in text props and `showToast(…)` (it comes from the feature's
  `strings.ts`), no raw colours or sizes in `*.styles.ts`, `import * as React`, no `forwardRef`, functions under 80
  lines, and imports that point down (`ui/` never imports `features/`, `shared/`, `app/` or `data/`).
- **Legacy**: everything else. The rules today's code breaks (`react/jsx-no-bind`, `no-shadow`, `@griffel/styles-file`
  and a few more) are off for it in the "Legacy quarantine" blocks. A cleanup moves files into the new folders rather
  than editing that list; once no legacy file breaks a rule, delete its line.

**Files not yet formatted** are listed in `.prettierignore`, below the generated paths. Every other file, including
every new file, must be formatted. Formatting the rest waits for the lib fixes in #36 and #37. To adopt a file:
`pnpm exec prettier --write <file>`, then delete its line. Markdown is not formatted.

**TypeScript 7.** `typescript-eslint` needs TypeScript's JS API, which TypeScript 7 (the Go compiler `pnpm typecheck`
uses) doesn't ship. `.pnpmfile.cjs` gives `typescript-eslint`'s packages TypeScript 6 of their own; drop it once
`typescript-eslint` supports 7. ESLint is on 10, and `eslint-plugin-react` and `eslint-plugin-jsx-a11y` don't list 10
as a peer yet, so they load through `@eslint/compat`'s `fixupPluginRules`.

## e2e tests and silo tags

Each silo's spec tags its `describe` with its silo (`{ tag: "@train" }`), and the `e2e` job runs one matrix entry
per tag, so a red job names the silo. A spec with none of the tags runs in `e2e (untagged)`. To give a new silo its
own job, add its tag to `matrix.silo` and to `SILOS` in `check.yml`. `@smoke` is in `SILOS` but not in the matrix: the
`smoke` job runs it on every PR. Keep it to one fast test; behaviour detail belongs in the silo specs.

The e2e and visual jobs run in `mcr.microsoft.com/playwright:v1.63.0-noble`, which ships Chromium and its system
libraries, so nothing is downloaded or apt-installed per run (the image is the browser cache). When `@playwright/test`
is bumped, bump the image tag in `check.yml` and `screenshots.yml` to the same version. The containers run with
`--init` so the Vite dev server Playwright starts is reaped when it exits; without it the second Playwright run in a job
finds the old server's PID in Vite's lock and refuses to start.

## Updating screenshots

Baselines must be made in the Playwright image the `visual` job uses; fonts render differently on a Mac. To accept
an intended visual change on a PR:

- add the label **update-screenshots** to the PR (every screen at every size); or
- **Actions > update screenshots > Run workflow**, choose the PR's branch under "Use workflow from", and optionally
  narrow it to some `sizes` and `screens`, or `gh workflow run "update screenshots" --ref <branch> -f sizes="tablet
  laptop" -f screens=@train`. `fresh` remakes a size from scratch, dropping baselines of removed screens.

The manual run uses the branch's own copy of `screenshots.yml`, so a branch made before the manual trigger
reached `main` fails with "does not have a workflow_dispatch trigger": merge `main` into it first, or use the label.

It makes each size in its own job in the image, compares once more, commits only the images that differ to the branch
in one commit as `github-actions[bot]` (refusing if the branch moved meanwhile) and removes the label. It refuses to
run on `main` and on forks. Only the commit job gets a write token. GitHub does not start `check` for that bot push;
the next push to the branch does (or run `check` by hand from Actions). Review the new images in the PR diff.

The bot commit is unattributed, so the `main` ruleset asks for an extra approval: the PR shows as blocked and the
`check` and `tauri` runs on that commit wait at "action required" until Paul approves them (Approve and run on the
PR) or approves the PR. Expect this after every label or manual re-baseline.

## Branch protection for `main` (Paul)

The `Main` ruleset applies to the default branch and requires a pull request (no approvals, since PRs are opened under
Paul's account) and these checks: `changes`, `lint`, `typecheck`, `unit`, `build`, and `ci` once it is on `main`.
`ci` stands in for the e2e, visual and cargo jobs: a PR that doesn't need one of those never reports it, so requiring
it directly would make GitHub wait forever. It also blocks deleting `main` and force-pushes.

## When main goes red

Revert first, fix later. `workflows/auto-revert.yml` watches every `check` run on a push to `main`:

1. **First failure:** it re-runs only the failed jobs, to rule out a flake. If they pass, nothing else happens.
2. **Second failure on the same commit:** it pushes a branch `revert/<short sha>` with `git revert` of that one commit
   (a merge commit is reverted against its first parent), opens a PR labelled `revert` that links the original PR and
   mentions its author, and comments on the original PR.
3. The revert PR goes through CI like any other and a human merges it. A PR opened with the workflow's own token
   doesn't start workflows, so the job starts `check` on the branch by dispatch; its results land on the PR's head
   commit.

It does nothing when a later commit on `main` has already passed `check`, when the failing commit is itself a revert,
or when `revert/<short sha>` already exists. It never reverts more than one commit, never pushes to `main` and never
touches tags. If the revert conflicts with later commits it opens no PR and asks the author, on the original PR, to fix
`main` by hand.

The revert commit is made by `github-actions[bot]`, so like a screenshot update its runs may wait at "action
required" until Paul approves them. For the workflow to open PRs at all, Settings > Actions > General > Workflow
permissions must have "Allow GitHub Actions to create and approve pull requests" ticked.

To try it: on a scratch repo or fork with this workflow, merge a commit that fails a unit test. Within a few minutes
the failed jobs re-run, fail again, and a revert PR appears.
