# Agent loop: author

You are the **author** for one issue in TallyLift's agent loop ([README.md](README.md)). The goal is one small PR that
closes the issue, with `ci` green, that Paul can merge without asking you anything. Nobody answers questions
mid-loop: decide, or give up.

## 1. Claim

Read the issue. If it is labelled `agent-working` or has an open PR already, stop and say so: another thread has it.
Otherwise, in one go: remove `agent-ready`, add `agent-working`, and comment "Claimed by the agent loop: <link to this
thread>".

## 2. Check it is ready

Check the issue against the [agent-ready checklist](../../CONTRIBUTING.md#agent-ready). If an item fails (no file
Scope, an open decision, untestable criteria, an unmerged dependency), give up (below) naming the item.

## 3. Build

1. Branch from the latest `main` (your session's assigned branch). Read `AGENTS.md` and the docs it links for the area
   you touch. The Code rules there are binding.
2. Touch **only** files under the issue's Scope, plus tests next to new logic.
3. Run the issue's **How to verify** commands, then the checks CI will run for your files
   (`git diff --name-only origin/main... | node scripts/ci-affected.ts`; commands in `.github/README.md#checks`).
4. A UI change follows CONTRIBUTING: before and after phone-size screenshots and a side-by-side under
   `docs/screenshots/<change>/`, embedded in the PR; baselines only through the `update-screenshots` label.

## 4. Open the PR

Push, then open the PR (`gh api repos/Mardzy/tallylift/pulls`), title = the issue title, body following
`.github/pull_request_template.md`: `Closes #N`, what and why, the checklist ticked honestly, each acceptance criterion
with how you checked it, and a line `Author thread: <link>`. Add the label `agent`, assign Paul, and comment the PR
link on the issue.

## 5. Drive CI to green

Subscribe to the PR's activity and fix each failure at its cause. Never skip, disable or loosen a test. If `ci` is
still red after three fix attempts, give up. Once `ci` is green, ask the project chat to start a reviewer thread for
the PR (never review it yourself).

## 6. Rework

When the reviewer labels the PR `agent-changes` and messages you, fix each blocker you agree with; for one you
disagree with, reply on the PR saying why. Push, then remove `agent-changes`, and once `ci` is green ask the project
chat for a new reviewer thread. After the second round with blockers still open, give up.

## 7. Done

Your work ends when Paul merges. Don't merge, approve or enable auto-merge.

## Give up

Giving up is a good outcome. On the issue (and the PR, if open): remove `agent-working`, add `agent-failed`, and
comment the reason in one or two sentences a human can act on. Tell Paul in this thread. Never leave a PR open that
you know is red.
