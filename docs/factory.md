# Factory safety rails and metrics

What agents in the loop ([`.claude/loop/`](../.claude/loop/README.md), #67) may not change, how that is enforced, and
the weekly numbers that decide when to give them more room or less (#68, epic #59).

## What only a human changes

An **agent PR** is a PR with the `automation/agent-pr` label (the loop's author thread adds it; it was called `agent` until 2026-12-24, and old label events keep that name, so the guard and metrics accept both). It may not change:

| Files | Why |
|---|---|
| `.github/workflows/`, `.github/actions/` | CI decides what "green" means, and release workflows ship the app |
| `.github/CODEOWNERS`, `scripts/agent-guard.ts`, `scripts/ci-affected.ts`, `scripts/factory-metrics.ts`, `scripts/adopt-baselines.sh` | The rails themselves, which checks a PR runs, and how agents are measured |
| `eslint.config.js`, `eslint-rules/` | The lint rules that enforce the Code rules: loosening one would turn a red CI green |
| `package.json`, `.pnpmfile.cjs`, `pnpm-workspace.yaml`, `.npmrc`, `.nvmrc`, `tsconfig*.json`, `vite.config.*`, `vitest.config.*`, `playwright.config.*`, `prettier.config.*` | Scripts, dependencies, install, Node, compiler, build, test and format settings CI runs with. A dependency an agent needs goes on the issue for a human to add |
| `src-tauri/tauri*.conf.json`, `src-tauri/capabilities/`, `src-tauri/gen/android/**` gradle files and `AndroidManifest.xml` | App identity, bundling, signing and native permissions |
| Key files anywhere (`*.keystore`, `*.jks`, `*.p12`, `*.pfx`, `*.pem`, `*.key`, `keystore.properties`) | Signing keys never belong in the repo |
| `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/conventions.md`, `docs/factory.md` | The rules authors and reviewers follow |
| `.claude/settings*.json`, `.claude/hooks/`, `.claude/loop/`, `.claude/skills/`, `.claude/agents/`, `.claude/commands/`, `.mcp.json` | The agents' own rules, hooks, skills, subagents, commands and tools |

Not files, and also human only: repository settings, rulesets, secrets, labels other than the loop's, release tags and
releases, merging and approving. The loop's rules already say so ([Who may do what](../.claude/loop/README.md#who-may-do-what)).

The list lives in `PROTECTED` in [`scripts/agent-guard.ts`](../scripts/agent-guard.ts); `.github/CODEOWNERS` mirrors it.
Change both together, in a human PR.

Not on the list: visual baselines (`e2e/visual/__screenshots__/`). An agent's UI change needs new ones, and they
change only through the `update screenshots` workflow. It pushes its images to a scratch branch and the PR's thread adopts
them with `scripts/adopt-baselines.sh` as its own commit, so no bot commit waits for Paul's approval
([Updating screenshots](ci.md#updating-screenshots)).

## How it is enforced

| Rail | Stops | State today |
|---|---|---|
| `protected files` check | An agent PR that changes a protected file | Reports on every PR and is a required check on `Main` (step 1 below, applied). The project chat's merge rule (`.claude/loop/dispatch.md#merge`) already waits for it |
| Main ruleset | Any push to `main` without a PR and a green `ci gate` and `protected files` | Live ([Branch protection](ci.md#branch-protection-for-main-paul)) |
| Session push limits | A Claude thread pushing anything but its own branch (so no tags, no `main`) | Live, in Claude's own git proxy |
| Release tag ruleset | Creating, moving or deleting `v*` tags without admin rights | Live (ruleset `Release tags`, `refs/tags/v*`; step 2 below is reference) |
| CODEOWNERS | Nothing by itself: it records who owns protected paths | Live; code owner review stays off (step 4) |

`protected files` runs on `pull_request` for **every** PR, so the check always reports. The step checks out the default
branch and runs main's copy of the script, whatever the PR changes. The workflow file itself comes from the PR
(GitHub blocks `pull_request_target` on public repositories by default), so an agent PR could edit it; that edit is a
protected path, and the project chat's merge rule runs main's copy of the guard itself before merging
([dispatch.md](../.claude/loop/dispatch.md#merge)), so it still can't merge (but see the limit in step 1 below). It
reads only the PR's file list from the API and never runs the PR's code. An agent PR that touches a protected file
fails. An agent PR is one labelled `automation/agent-pr` now or at any time before (from the PR's label events), so removing the
label doesn't turn a red run green; if GitHub can't answer, the check fails. Any other PR passes, and the check's
summary lists the protected files it changes, so a human sees them before merging. The check re-runs when labels
change, so adding `automation/agent-pr` checks a PR at once. A PR with more files than the API lists (3,000) fails.

**Limit: one identity.** Agent threads act through Paul's GitHub account, so GitHub can't tell an agent's push from
Paul's. The `automation/agent-pr` label is what marks agent work. Removing it doesn't lift the limits, but an agent PR that never
had it gets only the warning summary. Nothing checks that the author added it; a follow-up for the loop's guides
(protected, so a human PR) can make dispatch refuse to review an author's PR that lacks it. This guards against an
agent overstepping by mistake, not against a hostile one. Giving agents their own GitHub identity would let CODEOWNERS
reviews and ruleset bypass lists tell them apart.

## Settings Paul applies

None of this is applied by an agent. Each needs an admin token (`gh` signed in as Paul).

1. **Require `protected files`** in the `Main` branch ruleset (id `29531007`). **Applied** (the ruleset now requires `ci gate` and `protected files`); the steps below are kept for reference only. The check
   is called `protected files` (the job in the `protected files` workflow, reported by the GitHub Actions app, integration id
   `15368`), and it has reported on PRs since PR 94. It passes for every PR that isn't labelled `automation/agent-pr`, so it never
   blocks a human PR.

   **It isn't a hard gate for a PR that edits `.github/workflows/agent-guard.yml`.** The workflow runs on
   `pull_request`, so that PR's own copy of the workflow is what runs, and it could report green. Don't trust a green
   `protected files` on such a PR: the real gate there is the merge rule running main's copy of the guard, and Paul merging
   every PR that touches a protected file. Moving back to `pull_request_target` (if the repository's Actions policy
   allows it) would make the check a hard gate again.

   In the browser: Settings > Rules > Rulesets > `Main` > Require status checks to pass > Add checks, type
   `protected files`, pick the one from GitHub Actions, then Save changes. Or, signed in as Paul:

   ```sh
   id=$(gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Main") | .id')
   gh api repos/Mardzy/tallylift/rulesets/$id | jq '{name, target, enforcement, conditions, bypass_actors,
     rules: (.rules | map(if .type == "required_status_checks" then .parameters.required_status_checks =
       ((.parameters.required_status_checks + [{context: "protected files", integration_id: 15368}]) | unique_by(.context))
       else . end))} | del(.. | nulls)' | gh api -X PUT repos/Mardzy/tallylift/rulesets/$id --input -
   ```

   Check it took: this should print `protected files` and `ci gate`.

   ```sh
   gh api repos/Mardzy/tallylift/rulesets/29531007 \
     --jq '.rules[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context'
   ```

   Open PRs get the check on their next push or label change.

2. **Protect release tags** with a new tag ruleset named `Release tags`, so only a repository admin creates, moves or
   deletes tags matching `v*` (`refs/tags/v*`).

   In the browser: Settings > Rules > Rulesets > New ruleset > New tag ruleset. Name `Release tags`, Enforcement
   Active, Bypass list: Repository admin (Always allow), Target tags: Add target > Include by pattern > `v*`, then tick
   Restrict creations, Restrict updates and Restrict deletions, and Create. Or, signed in as Paul:

   ```sh
   gh api -X POST repos/Mardzy/tallylift/rulesets --input - <<'JSON'
   {"name": "Release tags", "target": "tag", "enforcement": "active",
    "conditions": {"ref_name": {"include": ["refs/tags/v*"], "exclude": []}},
    "rules": [{"type": "creation"}, {"type": "update"}, {"type": "deletion"}],
    "bypass_actors": [{"actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always"}]}
   JSON
   ```

   (`actor_id` 5 is the built-in Repository admin role.) Check it took: this should print one line with
   `Release tags`, `tag` and `active`.

   ```sh
   gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Release tags") | [.name, .target, .enforcement] | @tsv'
   ```

3. **Secrets and signing.** `.github/workflows/release.yml` reads the signing keys from the `release` environment
   (Settings > Environments), not from repository secrets, so only the release job can read them. Give the environment
   Paul as required reviewer, and limit deployments to the `v*` tags plus `main` (the manual dry run runs from `main`).
   Steps and the four secret names: [docs/releasing.md](releasing.md#secrets-and-the-release-environment).

4. **Leave "Require review from Code Owners" off.** Every PR is opened under Paul's account, and an author can't approve
   their own PR, so it would block every PR that touches a protected path. `protected files` is the gate for agent PRs.

5. **Check the Claude GitHub App's permissions** (Settings > Integrations > GitHub Apps > Claude > Configure): it needs
   contents, pull requests, issues and checks, and should not have administration or secrets.

## Metrics

`node scripts/factory-metrics.ts` prints the last 7 days (`--days 14` for longer); it reads GitHub through `gh api`. The
`agent metrics` workflow runs it every Monday at 07:00 UTC and on demand (Actions > agent metrics > Run workflow),
and writes the table to the run's summary page.

| Number | How it is counted |
|---|---|
| Agent PRs opened | `automation/agent-pr` PRs created in the window |
| Merged | `automation/agent-pr` PRs merged in the window |
| Closed unmerged | `automation/agent-pr` PRs closed without merging in the window (given up or replaced) |
| Reverted | `automation/agent-pr` PRs named by a revert PR (`Reverts #N`, from `auto-revert.yml` or GitHub's revert button) merged in the window |
| CI failures per PR | Commits on the PR with a failed `ci gate` run, re-runs included, averaged over PRs merged or closed in the window |
| Rework rounds per PR | Published `<!-- agent-review <sha> changes -->` reviews on the PR ([Rework rounds](../.claude/loop/README.md#rework-rounds)), same average |
| Median hours to merge | From PR opened to merged, for PRs merged in the window |

## Thresholds

Read the last four weekly reports together; one week is too few PRs to judge.

**Loosen** (Paul may allow auto-merge for low-risk agent PRs, the last criterion of #67) only when, over four weeks in a
row:

- at least 10 agent PRs merged in total;
- no agent PR reverted;
- CI failures per PR at most 1, and rework rounds per PR at most 1;
- closed unmerged at most 1 in 5 agent PRs;
- no `protected files` failure Paul had to deal with.

Start with docs-only and test-only PRs, then one silo at a time.

**Tighten** at once, when any of these happens in a week:

- an agent PR is reverted: pause new "start N" until the cause is written up on the issue, and turn off any auto-merge;
- CI failures per PR above 3, or rework rounds per PR above 1.5: the issues are too big or too vague; split them and
  tighten the [agent-ready checklist](../CONTRIBUTING.md#agent-ready);
- more than 1 in 3 agent PRs closed unmerged: stop dispatching that kind of issue;
- an agent PR touched a protected file: read why, fix the loop's instructions, and keep the label path human-only.

## Depends on the loop (#67)

The rails key on the loop's `automation/agent-pr` PR label (guard and metrics) and its `<!-- agent-review <sha> changes -->` review
marker (rework rounds). If the loop renames them, change `.github/workflows/agent-guard.yml`,
`scripts/factory-metrics.ts` and this page with it. Until the loop opens its first PR, the metrics read zero.
