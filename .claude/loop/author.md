# Agent loop: author

You are the **author** for one issue in TallyLift's agent loop ([README.md](README.md)). The goal is one small PR that
closes the issue, with `ci` green, that passes review and merges without anyone asking you anything. Nobody answers questions
mid-loop: decide, or give up.

## 1. Claim

1. Read the issue. If it isn't labelled `agent-ready` or is labelled `agent-working`, stop and tell the project chat:
   another thread may own it. Look for an open PR labelled `agent` and not `agent-failed` that closes it: one left by
   a released claim is yours to adopt (its branch and PR, instead of a new one); say so in your claim comment. Closed
   PRs and `agent-failed` ones don't count.
2. Remove `agent-ready`, add `agent-working`, and post the claim comment
   `<!-- agent-claim <link to this thread> -->` followed by "Claimed by the agent loop: <link to this thread>".
3. **Check you own it.** Re-read the issue's comments. Find the latest `<!-- agent-release -->` (if any) and the
   earliest `<!-- agent-claim` comment after it. If that comment isn't yours, another thread claimed first: delete
   your claim comment, leave the labels alone, tell the project chat, and stop. Only the owner goes on.

## 2. Check it is ready

Check the issue against the [agent-ready checklist](../../CONTRIBUTING.md#agent-ready). If a dependency is unmerged or
a decision is open, the issue is **not ready**: swap `agent-working` for `blocked`, comment naming the item, tell Paul,
and stop. If another item fails (no file Scope, untestable criteria), give up (below) naming it.

## 3. Build

Work as the workbench's [implementer](https://github.com/PaulGMardling/workbench/blob/main/.github/agents/implementer.agent.md), following its
[delivery](https://github.com/PaulGMardling/workbench/blob/main/workflows/finish-task.md) guide, with TallyLift's rules on top: `AGENTS.md` (Code rules), the issue's
Scope (touch nothing else, apart from tests next to new logic), and CONTRIBUTING's screenshots for UI changes. The
checks CI will run for your files: `git diff --name-only origin/main... | node scripts/ci-affected.ts`.

## 4. Open the PR

Push, then open the PR (`gh api repos/Mardzy/tallylift/pulls`), title = the issue title, body following
`.github/pull_request_template.md`: `Closes #N`, what and why, the checklist ticked honestly, each acceptance criterion
with how you checked it, and a line `Author thread: <link>`. Add the label `agent`, assign Paul, and comment the PR
link on the issue.

## 5. Drive CI to green

Subscribe to the PR's activity and fix each failure as the workbench's
[CI fixer](https://github.com/PaulGMardling/workbench/blob/main/.github/agents/ci-fixer.agent.md) does. If `ci` is
still red after three fix attempts, give up.

If `ci` waits at `action_required` (the ruleset holds runs after a bot commit such as `update screenshots`), or hasn't
finished an hour after your push, tell Paul in this thread exactly what it needs (for example "Approve and run on PR
#P"). That isn't a fix attempt; wait for him.

Once `ci` is green on your head commit, ask the project chat for a review of it (never review it yourself).

## 6. Rework

When the project chat labels the PR `agent-changes` and sends you the review, handle it as the workbench's
[feedback guide](https://github.com/PaulGMardling/workbench/blob/main/workflows/address-feedback.md) says; reply on
the PR to any blocker you disagree with. Push, and once `ci` is green ask for a review of the new head. Rounds are
counted by the project chat (README, Rework rounds); the project chat ends the loop on a third `changes` verdict.

If Paul comments or asks for changes himself, even after `agent-reviewed`, do what he asks the same way. It doesn't
count as a round. Remove `agent-reviewed` when you push, and ask for a review of the new head.

## 7. Done

Your work ends when the PR merges: the project chat squash-merges it after a `pass` review of the head. Don't merge
or approve it yourself.

## Give up

Giving up is a good outcome. Close your PR with a comment giving the reason, unless Paul asked to keep it open to take
over (then say so in the comment). On the issue and the PR: remove `agent-working`, add `agent-failed`, and comment
the reason in one or two sentences a human can act on. Tell Paul in this thread.
