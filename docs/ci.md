# CI

Nine workflows and one shared setup step.

| File | Runs | What |
|---|---|---|
| `workflows/check.yml` | every PR, every push to `main`, manual | All checks below, each its own job, in parallel |
| `workflows/tauri.yml` | PRs and pushes to `main` that touch `src-tauri/` (not its markdown files), `package.json` or the lockfile | `cargo check` of the Rust shell for Android (aarch64) and, in `cargo-check-windows` on `windows-latest`, for Windows (x86_64 MSVC); not required, since it doesn't run on every PR |
| `workflows/release.yml` | a `v*.*.*` tag, manual (dry run) | Lint, typecheck and unit tests, then builds the signed APK and publishes the GitHub Release; a manual run uploads the APK as an artifact and publishes nothing ([docs/releasing.md](releasing.md#cutting-a-release)) |
| `workflows/auto-revert.yml` | when a `check` run on a push to `main` fails | Re-runs the failed jobs once; if they fail again, `scripts/auto-revert.ts` decides whether to revert and opens a PR that reverts that commit (see [When main goes red](#when-main-goes-red)) |
| `workflows/agent-guard.yml` | every PR (runs main's copy of the script) | The `protected files` check: fails a PR labelled `automation/agent-pr` that changes a file only a human may change; for other PRs, passes and lists those files ([docs/factory.md](factory.md)) |
| `workflows/scope.yml` | every PR (runs main's copy of the script) | The `issue scope` check: lists the files a PR changes outside the `## Scope` of the issue it closes; warns only, not required ([docs/conventions.md](conventions.md#guard-rails)) |
| `workflows/storybook-pages.yml` | daily at 04:17 UTC, manual | Builds Storybook and publishes it to GitHub Pages when `main` moved since the last publish (`scripts/storybook-stale.ts`); a manual run always builds ([docs/development.md](development.md#docs-site)) |
| `workflows/factory-metrics.yml` | Mondays, manual | Agent loop numbers for the last week on the summary page ([docs/factory.md](factory.md#metrics)) |
| `workflows/screenshots.yml` | manual, or the `automation/update-screenshots` PR label | Regenerates visual baselines (`scripts/screenshot-sizes.ts` picks the sizes and builds the summary table) and commits them to the scratch branch `screenshots/<branch>`; the PR's thread adopts them with `scripts/adopt-baselines.sh` ([Updating screenshots](#updating-screenshots)) |
| `actions/setup/action.yml` | used by the jobs | Node from `.nvmrc`, pnpm from `package.json` via corepack, cached pnpm store, `pnpm install --frozen-lockfile` |

A new push to a PR cancels that PR's run still in progress, so only the latest commit is checked. Runs on
`main` are never cancelled.

## Which jobs a PR runs

A PR runs only the jobs its files need. The first job, `changes`, lists the files the PR changes and passes them to
`scripts/ci-affected.ts`, which decides. The run's summary page shows what it picked and why, file by file.
`smoke` isn't picked: it runs on every PR, whatever the PR changes, on top of the jobs below.
`lint`, `typecheck`, `unit`, `build` and `smoke` are steps of one job, `build, format, lint, typecheck + unit` (job id `checks`; one runner and one install instead of five
queued jobs); a step the PR doesn't need is skipped, and a failed step doesn't stop the later ones.

| The PR changes | Jobs that run |
|---|---|
| Only docs or editor config (`README.md` files outside `sample-data/`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`, `docs/`, `.claude/`, `eslint.config.js`, `eslint-rules/`, `prettier.config.js`, `.prettierignore`) | `lint` |
| A screen or component only its own silo uses (`SILO_FILES` in the script), or that silo's spec | `lint`, `typecheck`, `unit`, `build`, that silo's e2e group plus the `@shell` group, `visual` |
| Anything else: `lib/`, `sample-data/`, shared pieces such as `settings.ts`, `Shell.tsx`, `routes.tsx`, `e2e/helpers.ts`, a new file | every job except `cargo check` |
| Release plumbing (`release.yml`, `updater-manifest.yml`, `scripts/find-apk.ts`, `apk-signer.ts`, `release-version.ts`, `updater-manifest.ts`) | `lint`, `typecheck`, `unit`, `build` |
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
and a test next to the code (`src/**/*.test.ts(x)`) runs typecheck, unit and build only. For a file outside those
folders that only one silo uses, add it to `SILO_FILES` to get the faster run. `pnpm test` checks the script (`test/ci-affected.test.ts`). To see what a branch would run:
`git diff --name-only origin/main... | node scripts/ci-affected.ts`.

## Checks

| Check (step of the `build, format, lint, typecheck + unit` job, or job name) | What it catches | Run it locally |
|---|---|---|
| `change file` (PRs only) | A PR that changes code, CI or docs and adds no file in `change/` ([change/README.md](../change/README.md)). Skipped for the release PR and Dependabot | `git diff --name-status --no-renames origin/main... \| node scripts/changes.ts require` |
| `lint` | ESLint rules and Prettier formatting. Also writes the size and style metrics for `src/` (`scripts/code-metrics.ts`) and feature flags older than 60 days (`scripts/flags.ts`, as warnings) to the run's summary page | `pnpm lint` and `pnpm format:check` (`pnpm format` fixes formatting, `pnpm lint --fix` fixes what ESLint can) |
| `typecheck` | Type errors | `pnpm typecheck` |
| `unit` | Vitest tests in `test/` and next to the code in `src/` and `lib/` | `pnpm test` |
| `build` | Vite production build | `pnpm build` |
| `e2e (group-1)` … `e2e (group-3)` | The silos' end-to-end tests in three jobs (`@train` `@results`; `@shell` `@profile` `@chat`; `@library` `@splits` `@first-run` `@github-sync` and untagged), each silo a separate step in its job, so the log names the silo that failed | `pnpm e2e --grep @train` (any tag) |
| `smoke` | The core journey on every PR, even a docs-only one: open the demo, log a set, it shows as logged and survives a reload (`e2e/smoke.spec.ts`, `@smoke`) | `pnpm e2e --grep @smoke` |
| untagged (in `e2e (group-3)`) | Any e2e test without one of those tags or `@smoke`, so a new spec is never skipped | `pnpm e2e --grep-invert "@train\|@shell\|@profile\|@library\|@splits\|@first-run\|@results"` |
| `visual (phone)` | The phone size's screenshots (every screen) against its baselines, in `mcr.microsoft.com/playwright:v1.66.0-noble`. The only visual job a PR runs | `pnpm exec playwright test --project=visual-phone` (any size), or `pnpm visual` for all; matches CI only inside that image (see below) |
| accessibility (axe), a step of `visual (phone)` | axe-core on every screen the visual spec opens, in light and dark + left-handed, at phone size (`e2e/a11y/`). **Required**: a red scan fails `visual (phone)`, and so `ci gate`, and leaves a run summary and the `a11y-report` artifact. It adds no job: it shares `visual (phone)`'s image and checkout. A violation not listed in `e2e/a11y/known.ts` fails it, and so does a listed one that no longer fires | `pnpm a11y` (needs the Playwright image's browsers, like `pnpm e2e`) |
| `visual more (more-1)`, `(more-2)` | The other six sizes against their baselines. Only on pushes to main and manual runs, **advisory** (`continue-on-error`, not part of `ci gate`): a red one means those baselines drifted, refresh them as described under Updating screenshots | `pnpm exec playwright test --project=visual-tablet` (any size) |
| `launch check` (steps of the release workflow's `windows` and `linux` jobs, dry run and tag run) | The built Windows program and the Linux AppImage each start and stay up for 15 seconds (Linux under `xvfb-run`). A crash at startup turns the job red; it does not click anything. The manual list for what it cannot see is [desktop-smoke.md](native/desktop-smoke.md) | `pnpm tauri build --bundles nsis` (Windows) or `--bundles appimage` (Linux), then `scripts/desktop-launch-check.sh <program> 15` (`xvfb-run -a` in front on Linux) |
| `cargo check` | The Rust shell in `src-tauri` compiles for desktop Linux | `pnpm build && cd src-tauri && cargo check` |
| `ci gate` | Waits for every job above and fails if one failed or was cancelled (a skipped job is fine). The one check to require | runs on GitHub only |

Before pushing: `pnpm lint && pnpm format:check && pnpm check && pnpm build && pnpm e2e`.

When a job fails, the PR shows the failing line as an annotation (lint, e2e, visual), and failed e2e and visual jobs
upload their Playwright report as an artifact (`e2e-results-<group>`, `visual-report-<group>`) on the run's summary page. The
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
- **Everything else** (`lib/`, `e2e/`, `test/`, `scripts/` and the few files left directly in `src/`) passes the
  general rules (`no-shadow`, `dot-notation`, `no-empty-function` and the rest) but not the UI-only ones above.

**Formatting.** Every file is formatted except the generated and third-party paths listed in `.prettierignore`.
Markdown is not formatted.

**TypeScript 7.** `typescript-eslint` needs TypeScript's JS API, which TypeScript 7 (the Go compiler `pnpm typecheck`
uses) doesn't ship. `.pnpmfile.cjs` gives `typescript-eslint`'s packages TypeScript 6 of their own; drop it once
`typescript-eslint` supports 7. ESLint is on 10, and `eslint-plugin-react` and `eslint-plugin-jsx-a11y` don't list 10
as a peer yet, so they load through `@eslint/compat`'s `fixupPluginRules`.

## e2e tests and silo tags

Each silo's spec tags its `describe` with its silo (`{ tag: "@train" }`). The `changes` job puts the tags in three
buckets (`E2E_BUCKETS` in `scripts/ci-affected.ts`) and the `e2e` job runs one bucket per matrix entry, one step
per silo, so the log names the silo that failed. A spec with none of the tags runs as `untagged` in the third bucket. To
give a new silo a tag, add it to `E2E_BUCKETS` and to `SILOS` in `check.yml`. `@smoke` is in `SILOS` but not in a bucket: the
`smoke` step of the `build, format, lint, typecheck + unit` job runs it on every PR. Keep it to one fast test; behaviour detail belongs in the silo specs.

The e2e and visual jobs run in `mcr.microsoft.com/playwright:v1.66.0-noble`, which ships Chromium and its system
libraries, so nothing is downloaded or apt-installed per run (the image is the browser cache). When `@playwright/test`
is bumped, bump the image tag in `check.yml` and `screenshots.yml` to the same version. The containers run with
`--init` so the Vite dev server Playwright starts is reaped when it exits; without it the second Playwright run in a job
finds the old server's PID in Vite's lock and refuses to start.

## Updating screenshots

Baselines must be made in the Playwright image the `visual` job uses; fonts render differently on a Mac. To accept
an intended visual change on a PR:

- add the label **automation/update-screenshots** to the PR (every screen at the phone size, the only size a PR is gated on); or
- **Actions > update screenshots > Run workflow**, choose the PR's branch under "Use workflow from", and optionally
  narrow it to some `sizes` and `screens`, or `gh workflow run "update screenshots" --ref <branch> -f sizes="tablet
  laptop" -f screens=@train`. With `screens`, the matching baselines are deleted first, so they are always remade (a
  text-only change under the comparison tolerance is not kept). `fresh` remakes a size from scratch, dropping
  baselines of removed screens.

A PR updates the **phone** baselines only. The other sizes are compared after a merge by the advisory `visual more`
jobs, which find a merged UI change has moved their screens. Those jobs show green in the checks list (they are
advisory), so after a main run look at the run page: a failed `visual more` leaves a warning annotation, a summary that says
what to do, and a `visual-report-more-N` artifact. Refresh them in one PR when that happens, not
in every UI PR: run **update screenshots** on a branch with `sizes` = `rest` (all sizes but phone), adopt the scratch
commit, and open the PR. `sizes` = `all` does phone and the rest at once.

The manual run uses the branch's own copy of `screenshots.yml`, so a branch made before the manual trigger
reached `main` fails with "does not have a workflow_dispatch trigger": merge `main` into it first, or use the label.

It makes each size in its own job in the image, compares once more, and commits only the images that differ in one
commit to the scratch branch `screenshots/<branch>` (refusing if the branch moved meanwhile), then removes the label.
It refuses to run on `main` and on forks. Only the commit job gets a write token.

It does **not** push to the PR's branch: a `github-actions[bot]` commit there leaves the PR's runs at "action required"
(the Actions approval policy and the `main` ruleset's extra approval both treat the bot as unattributed), and only
Paul can click Approve and run. Instead the thread that owns the PR adopts the images, as itself:

```
scripts/adopt-baselines.sh <branch>   # on that branch: commits the scratch commit's PNGs as you, pushes, deletes the scratch
```

That push starts the normal `check`, `issue scope`, `protected files` and `native builds` runs. The script refuses if the branch changed
since the baselines were made, even by a merge of `main` (run the workflow again), and adopts PNG files only. A run that
finds nothing changed deletes the scratch branch, and closing a PR deletes it too. Review the new images in the PR diff.

## Branch protection for `main` (Paul)

This is the target setup. The live settings change only when Paul applies the commands below; until then, check them
with the read commands at the end of this section.

The `Main` ruleset (Settings > Rules > Rulesets > Main) applies to the default branch, with no bypass list, so it
binds admins too. It:

- requires a pull request to change `main` (no approvals, since PRs are opened under Paul's account), which also
  blocks direct pushes;
- requires an extra approval for unattributed changes (`require_extra_approval_for_unattributed_changes`), commits
  no person made. A commit from a bot such as `github-actions[bot]` counts, and the PR's runs then wait as **action
  required** until Paul approves them on the PR. That is why the `update screenshots` workflow never pushes to a PR
  branch;
- requires the `ci gate` and `protected files` checks, without requiring the branch to be up to date with `main` ("Require
  branches to be up to date" is off, so an open PR doesn't need `main` merged in each time `main` moves);
- allows squash merge only;
- blocks force-pushes and deleting `main`;
- has a code coverage rule (80% minimum). Nothing in CI uploads coverage to GitHub yet, so the rule has no report to
  check; confirm what it does on a PR before relying on it.

`ci gate` is the only required build check (`protected files` is the other required check: [docs/factory.md](factory.md)). It waits for every job in `check.yml` and fails if one failed or was cancelled, so it
stands in for all of them. Don't require a job such as `e2e (group-1)` or `visual (phone)` directly: a PR that doesn't need one
never reports it, so GitHub would wait for it forever.

**Not gated:** the Android `cargo-check` and `cargo-check-windows` in `tauri.yml` are a separate workflow, so `ci gate` doesn't wait for them, and a PR can
merge with it red. It runs only on PRs that touch `src-tauri/` (not its markdown files), `package.json` or the lockfile: check it by hand on
those before merging. `cargo-check-windows` has to be green on main for a week before anyone requires it. Locally,
`rustup target add x86_64-pc-windows-msvc` then `cd src-tauri && cargo check --locked --target x86_64-pc-windows-msvc` runs the
same check on any OS (a stand-in `dist/index.html` must exist).

The repository settings (Settings > General > Pull Requests) allow squash merging only, titled with the PR title and
described by its body, and delete head branches automatically.

To apply all of this from a terminal (needs an admin token):

```sh
gh api -X PATCH repos/Mardzy/tallylift \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY
id=$(gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Main") | .id')
gh api repos/Mardzy/tallylift/rulesets/$id | jq '{name, target, enforcement, conditions, bypass_actors,
  rules: (.rules | map(
    if .type == "pull_request" then .parameters.allowed_merge_methods = ["squash"]
    elif .type == "required_status_checks" then .parameters.strict_required_status_checks_policy = false
      | .parameters.required_status_checks = [{context: "ci gate", integration_id: 15368},
          {context: "protected files", integration_id: 15368}]
    else . end))} | del(.. | nulls)' | gh api -X PUT repos/Mardzy/tallylift/rulesets/$id --input -
```

`integration_id` 15368 is GitHub Actions, so only `ci gate` and `protected files` checks reported by Actions count. `del(.. | nulls)` drops
unset fields such as the coverage rule's `max_coverage_drop`, which the read returns as `null`.

To see the current state (read only):

```sh
gh api repos/Mardzy/tallylift --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge,
  delete_branch_on_merge, squash_merge_commit_title, squash_merge_commit_message}'
id=$(gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Main") | .id')
gh api repos/Mardzy/tallylift/rulesets/$id
```

### Break-glass

When `main` must change and a PR can't do it (CI itself is broken on `main` and the revert can't pass, or GitHub
Actions is down):

1. Open an issue saying what is broken and why the normal path can't work.
2. Settings > Rules > Rulesets > Main, set **Enforcement status** to **Disabled** and save, or:

   ```sh
   id=$(gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Main") | .id')
   gh api -X PUT repos/Mardzy/tallylift/rulesets/$id -f enforcement=disabled
   ```

3. Make the smallest change that fixes it (a revert if possible), and push it.
4. Set the ruleset back to **Active** straight away (the same call with `-f enforcement=active`), and link the commit
   in the issue.

Never force-push `main`, even with the ruleset off.

## When main goes red

Revert first, fix later. `workflows/auto-revert.yml` watches every `check` run on a push to `main`:

1. **First failure:** it re-runs only the failed jobs, to rule out a flake. If they pass, nothing else happens.
2. **Second failure on the same commit:** it pushes a branch `revert/<short sha>` with `git revert` of that one commit
   (a merge commit is reverted against its first parent), opens a PR labelled `kind/revert` that links the original PR and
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
