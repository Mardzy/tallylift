# Factory safety rails and metrics

What agents in the loop ([`.claude/loop/`](../.claude/loop/README.md), #67) may not change, how that is enforced, and
the weekly numbers that decide when to give them more room or less (#68, epic #59).

## What only a human changes

An **agent PR** is a PR with the `agent` label (the loop's author thread adds it). It may not change:

| Files | Why |
|---|---|
| `.github/workflows/`, `.github/actions/` | CI decides what "green" means, and release workflows ship the app |
| `.github/CODEOWNERS`, `scripts/agent-guard.ts`, `scripts/ci-affected.ts`, `scripts/factory-metrics.ts` | The rails themselves, which checks a PR runs, and how agents are measured |
| `src-tauri/tauri*.conf.json`, `src-tauri/capabilities/`, `src-tauri/gen/android/**/*.gradle(.kts)` | App identity, bundling, signing and native permissions |
| Key files anywhere (`*.keystore`, `*.jks`, `*.p12`, `*.pfx`, `*.pem`, `*.key`, `keystore.properties`) | Signing keys never belong in the repo |
| `.claude/settings.json`, `.claude/hooks/`, `.claude/loop/` | The agents' own rules and hooks |

Not files, and also human only: repository settings, rulesets, secrets, labels other than the loop's, release tags and
releases, merging and approving. The loop's rules already say so ([Rules for every agent](../.claude/loop/README.md)).

The list lives in `PROTECTED` in [`scripts/agent-guard.ts`](../scripts/agent-guard.ts); `.github/CODEOWNERS` mirrors it.
Change both together, in a human PR.

## How it is enforced

| Rail | Stops | Where |
|---|---|---|
| `agent-guard` check | An agent PR that changes a protected file | `.github/workflows/agent-guard.yml`, required in the Main ruleset |
| Main ruleset | Any push to `main` without a PR and a green `ci` | [Branch protection](../.github/README.md#branch-protection-for-main-paul) |
| Session push limits | A Claude thread pushing anything but its own branch (so no tags, no `main`) | Claude's own git proxy |
| CODEOWNERS | Nothing by itself; requests Paul's review on protected paths and documents ownership | `.github/CODEOWNERS` |
| Release tag ruleset | Creating, moving or deleting `v*` tags without admin rights | Repository rulesets (Paul applies it, below) |

`agent-guard` runs on `pull_request_target`, so GitHub always runs main's copy of the workflow and script: a PR can't
edit the guard to let itself through. It reads only the PR's file list from the API and never runs the PR's code. It
re-runs when labels change, so adding `agent` to a PR checks it at once. A PR without the label passes.

**Limit: one identity.** Agent threads act through Paul's GitHub account, so GitHub can't tell an agent's push from
Paul's. The label is what marks agent work, and removing it is a human decision (the reviewer checks the label is still
there). This guards against an agent overstepping by mistake, not against a hostile one. Giving agents their own GitHub
identity would let CODEOWNERS reviews and ruleset bypass lists tell them apart; that is a later step, if ever needed.

## Settings Paul applies

None of this is applied by an agent. Each needs an admin token (`gh` signed in as Paul).

1. **Require `agent-guard`** in the Main ruleset, after this lands on `main` (the check doesn't exist before):

   ```sh
   id=$(gh api repos/Mardzy/tallylift/rulesets --jq '.[] | select(.name == "Main") | .id')
   gh api repos/Mardzy/tallylift/rulesets/$id | jq '{name, target, enforcement, conditions, bypass_actors,
     rules: (.rules | map(if .type == "required_status_checks" then .parameters.required_status_checks =
       ((.parameters.required_status_checks + [{context: "agent-guard", integration_id: 15368}]) | unique_by(.context))
       else . end))} | del(.. | nulls)' | gh api -X PUT repos/Mardzy/tallylift/rulesets/$id --input -
   ```

   Open PRs get the check on their next push or label change.

2. **Protect release tags** so only an admin creates, moves or deletes `v*` tags:

   ```sh
   gh api -X POST repos/Mardzy/tallylift/rulesets --input - <<'JSON'
   {"name": "Release tags", "target": "tag", "enforcement": "active",
    "conditions": {"ref_name": {"include": ["refs/tags/v*"], "exclude": []}},
    "rules": [{"type": "creation"}, {"type": "update"}, {"type": "deletion"}],
    "bypass_actors": [{"actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always"}]}
   JSON
   ```

3. **Secrets and signing.** There is no release workflow yet. When there is one, keep signing keys and store tokens as
   secrets of a `release` environment (Settings > Environments) with Paul as required reviewer and deployments limited
   to `v*` tags, not as repository secrets, so only a release job Paul approves can read them.

4. **Leave "Require review from Code Owners" off.** Every PR is opened under Paul's account, and an author can't approve
   their own PR, so it would block every PR that touches a protected path. `agent-guard` is the gate.

5. **Check the Claude GitHub App's permissions** (Settings > Integrations > GitHub Apps > Claude > Configure): it needs
   contents, pull requests, issues and checks, and should not have administration or secrets.

## Metrics

`node scripts/factory-metrics.ts` prints the last 7 days (`--days 14` for longer); it reads GitHub through `gh api`. The
`factory metrics` workflow runs it every Monday at 07:00 UTC and on demand (Actions > factory metrics > Run workflow),
and writes the table to the run's summary page.

| Number | How it is counted |
|---|---|
| Agent PRs opened | `agent` PRs created in the window |
| Merged | `agent` PRs merged in the window |
| Closed unmerged | `agent` PRs closed without merging in the window (given up or replaced) |
| Reverted | `agent` PRs named by a revert PR (`Reverts #N`, from `auto-revert.yml` or GitHub's revert button) opened in the window |
| CI failures per PR | Commits on the PR whose `ci` check failed, averaged over PRs merged or closed in the window |
| Rework rounds per PR | Times the reviewer labelled the PR `agent-changes`, same average |
| Median hours to merge | From PR opened to merged, for PRs merged in the window |

## Thresholds

Read the last four weekly reports together; one week is too few PRs to judge.

**Loosen** (Paul may allow auto-merge for low-risk agent PRs, the last criterion of #67) only when, over four weeks in a
row:

- at least 10 agent PRs merged in total;
- no agent PR reverted;
- CI failures per PR at most 1, and rework rounds per PR at most 1;
- closed unmerged at most 1 in 5 agent PRs;
- no `agent-guard` failure Paul had to deal with.

Start with docs-only and test-only PRs, then one silo at a time.

**Tighten** at once, when any of these happens in a week:

- an agent PR is reverted: pause new "start N" until the cause is written up on the issue, and turn off any auto-merge;
- CI failures per PR above 3, or rework rounds per PR above 1.5: the issues are too big or too vague; split them and
  tighten the [agent-ready checklist](../CONTRIBUTING.md#agent-ready);
- more than 1 in 3 agent PRs closed unmerged: stop dispatching that kind of issue;
- an agent PR touched a protected file: read why, fix the loop's instructions, and keep the label path human-only.

## Depends on the loop (#67)

The rails key on the loop's labels: `agent` (PR) for the guard and the metrics, `agent-changes` for rework rounds. If
#67 renames them, change `.github/workflows/agent-guard.yml`, `scripts/factory-metrics.ts` and this page with
it. Until the loop opens its first PR, the metrics read zero.
