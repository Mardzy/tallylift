# Contributing

TallyLift is built in **silos**: slices of the app that can be worked in parallel because each owns its own files and
tests. Every silo has a GitHub issue, and every change starts from one.

## Setup

```sh
corepack enable   # once: provides the pnpm version pinned in package.json
fnm use           # reads .nvmrc (Node 24 LTS); `fnm env --use-on-cd` switches per folder
```

Then follow the [Quick start](docs/development.md#quick-start). `pnpm build` makes the production web build in `dist/`.

Lint and format: `pnpm lint`, `pnpm format`. Tests: [unit](test/README.md) and [end-to-end and visual](e2e/README.md). Desktop and Android:
[src-tauri/README.md](src-tauri/README.md).

## Silos

| Silo | Issue | What it owns |
|---|---|---|
| 0 Test harness and visual regression | [#2](https://github.com/Mardzy/tallylift/issues/2) | `e2e/`, `test/` setup, `playwright.config.ts`, fonts, CI check workflow |
| 1 Data and storage | [#3](https://github.com/Mardzy/tallylift/issues/3) | `lib/store/`, file read and write in `lib/`, `src/data/` |
| 2 Plan engine | [#4](https://github.com/Mardzy/tallylift/issues/4) | Splits, rotation and wizard logic in `lib/` |
| 3 Train | [#5](https://github.com/Mardzy/tallylift/issues/5) | Logging a workout |
| 4 Results and review | [#6](https://github.com/Mardzy/tallylift/issues/6) | Past days and the review page |
| 5 Library, splits and first run | [#7](https://github.com/Mardzy/tallylift/issues/7) | Exercises, splits editor, welcome and wizard |
| 6 Profile, settings and units | [#8](https://github.com/Mardzy/tallylift/issues/8) | Profile, theme, left-handed mode, units |
| 7 App shell and navigation | [#9](https://github.com/Mardzy/tallylift/issues/9) | Bottom bar, menu, routes, toasts |
| 8 Native shell | [#10](https://github.com/Mardzy/tallylift/issues/10) | `src-tauri/`, `src/data/tauri-fs.ts`, `scripts/with-cargo.sh` |
| AI coach | [#117](https://github.com/Mardzy/tallylift/issues/117) | `lib/commands/`, `lib/agent/`, `src/features/chat/`, `src/features/chat-settings/`; see [docs/agent.md](docs/agent.md) |
| 9 Nutrition | [#11](https://github.com/Mardzy/tallylift/issues/11) | A Nutrition tab (not started) |

The exact files per silo are listed in [src/README.md](src/README.md#files-by-silo), [lib/README.md](lib/README.md#files)
and [test/README.md](test/README.md#files). Each silo has its own e2e tag (`@train`, `@results`, ...), listed in
[e2e/README.md](e2e/README.md#specs-by-silo). The full plan is in the
[silos and visual regression plan](https://claude.ai/artifact/4nDEJSnQ4yBvag2gHKApNf).

## Issues

Every silo issue has the same sections:

- **Scope**: the files the silo may touch.
- **Acceptance criteria**: a checklist; the PR ticks it.
- **How to verify**: the commands (usually `pnpm e2e --grep @<tag>`) and any check on the phone.
- **How to work it**: the rules below.

Work that is not a silo (docs, CI, sync) gets its own issue in the same shape.

New issues start from a form (**Task**, **Bug** or **Epic**); blank issues are off. The forms ask for each section and
the silo, and whoever triages adds the matching `area/*` label.

### Agent-ready

Only Paul, or the project chat when Paul asks for it in the project, writes a `status/ready` issue or adds the label.
The minimum the body needs (Goal, Scope, Acceptance criteria, How to verify, Decisions, Depends on) is in
[.claude/loop/README.md](.claude/loop/README.md#writing-an-issue). An issue gets the label only when all of these hold.
If one doesn't, fix the issue or label it `status/blocked`.

- [ ] **Scope lists files**: the exact files or folders the work may touch, inside one silo.
- [ ] **No open decisions**: nothing in it waits on a choice from Paul (design, naming, behaviour). Decisions already
      made are written in the issue.
- [ ] **Acceptance criteria are testable**: each item can be checked by a test, a command or a screenshot, not by taste.
- [ ] **Verify commands are given**: How to verify names the commands to run (for example `pnpm e2e --grep @train`).
- [ ] **Dependencies are merged**: every issue or PR it depends on is closed or merged.
- [ ] **Area label set**: one `area/*` label, or none for work that is not a silo.

Epics are never `status/ready`; their task issues are.

### Agent loop

When Paul says "start N", a `status/ready` issue is picked up by Claude threads in Paul's Claude project (nothing starts
on the label alone): an author thread claims it (label `status/in-progress`), opens a PR labelled `automation/agent-pr` and drives CI to
green; a separate, read-only reviewer thread reviews it against the acceptance criteria and the Code rules, and the
project chat publishes that review and labels the PR `review/approved` or `review/changes-needed`. A `pass` merges it. An issue that
turns out not ready goes to `status/blocked`; an agent that gives up closes its PR and labels the issue `status/abandoned` with
the reason. The steps, labels and each agent's instructions are in [.claude/loop/](.claude/loop/README.md).

## How to work an issue

- **One feature branch and one PR into `main` per silo** (a big silo can be split into a few PRs; its issue says so).
  The PR says `Closes #<issue>`.
- **Write code to the [Code rules](AGENTS.md#code-rules)** ([conventions](docs/conventions.md)). New code goes in
  `src/app`, `src/ui`, `src/shared` or `src/features`, where lint enforces them.
- **Touch only the files listed under Scope.** Anything another silo needs goes on that silo's issue.
- CI (`check.yml`) must be green: lint and formatting, typecheck, unit tests, build, e2e per silo, visual and
  `cargo check`. Each runs locally with the command in [docs/ci.md](docs/ci.md).
- A change to how a screen looks updates its screenshots: see
  [Visual regression](e2e/README.md#visual-regression). Baselines change only through the `update screenshots`
  workflow (a manual run or the `automation/update-screenshots` label, then `scripts/adopt-baselines.sh <branch>`; see
  [Updating screenshots](docs/ci.md#updating-screenshots)), never by committing images made locally. A PR updates the phone baselines only; the other sizes are refreshed
  together after merges (see [Updating screenshots](docs/ci.md#updating-screenshots)).
- The PR for a UI change embeds before and after phone-size screenshots, plus a side-by-side, committed under
  `docs/screenshots/<change>/`.

**Done means**: the acceptance criteria are ticked, the code follows the [Code rules](AGENTS.md#code-rules) (a new or changed `src/ui` component has its story), the silo's
own checks pass (CI is required to merge), and the adversarial review passed. Paul tries UI changes on his phone after
they merge; if one is broken, revert first.

## Trunk rules

`main` is the trunk: it is always green and always shippable, and everything reaches it through a PR.

- **Small PRs, one issue each.** A PR does one thing, says `Closes #<issue>`, and is small enough to review in one
  sitting. Split a big issue into several PRs rather than one large one.
- **Short-lived branches.** Branch from the latest `main` and merge within a day or two. When GitHub says the branch is
  out of date with `main`, use **Update branch** on the PR, or merge `main` into it.
- **CI and review are the gate.** Every PR gets an adversarial review from a reviewer thread. When that review of its
  head passes and the checks in [the merge rule](.claude/loop/dispatch.md#merge) are green, the project chat
  squash-merges it, so Paul doesn't have to; PRs that touch the files the `protected files` check protects (`docs/factory.md`) he
  merges himself. The PR body names its author thread (`Author thread: <link>`). Never skip, disable or loosen a test to get green.
  The Android `cargo-check` (`tauri.yml`) is outside the gate: on a PR that touches `src-tauri/`, `package.json` or
  `pnpm-lock.yaml`, check it is green too.
- **Name branches and change files by type.** See [Branch names](#branch-names). A PR that changes code, CI or docs
  adds a change file with `pnpm run change`, whose comment reads `fix: <sentence for the person using the app>`; CI
  fails without it. Type `none` keeps it out of the changelog and the version. PRs that change only tests or
  screenshots need none ([change/README.md](change/README.md)).
- **Squash merge only.** One PR becomes one commit on `main`, titled with the PR title. The branch is deleted after
  merge.
- **Revert first when `main` breaks.** If something on `main` is broken (CI red, the app broken on the phone), revert
  the PR that broke it straight away (**Revert** on the merged PR opens the revert PR), then fix it forward on a new
  branch. Don't stack fixes on a broken `main`.
- **No direct pushes, no force-pushes,** for anyone, admins included. The rules and the break-glass procedure are in
  [Branch protection for `main`](docs/ci.md#branch-protection-for-main-paul).

## Branch names

`<type>/<issue>-<description>`, for example `fix/855-rotation-names`; leave the number out only when there is no issue.
The types are the [Conventional Commits](https://www.conventionalcommits.org) set (commitlint's
`config-conventional`, and the Fluent UI way). Agents use these names too, not `claude/...`.

| Type | For |
| --- | --- |
| `feat` | something new for the person using the app |
| `fix` | a bug fix |
| `perf` | a speed or size improvement |
| `refactor` | a code change that alters no behaviour |
| `docs` | documentation only |
| `style` | formatting only |
| `test` | tests or screenshots only |
| `build` | the build or dependencies |
| `ci` | workflows and checks |
| `chore` | other upkeep |
| `revert` | undoing an earlier change |

Automation names its own branches: `release/next`, `revert/<sha>`, `screenshots/<branch>` and `dependabot/...`.

## Data

Tests and the demo run on fake data only. Before adding any data or fixtures, read
[Sample data](docs/data-format.md#sample-data).
