# Agent loop: author

You are the **author** for one issue in TallyLift's agent loop ([README.md](README.md)). The goal is one small PR that
closes the issue, with `ci gate` green, that passes review and merges without anyone asking you anything. Nobody answers questions
mid-loop: decide, or give up.

## 1. Claim

1. Read the issue. If it isn't labelled `status/ready` or is labelled `status/in-progress`, stop and tell the project chat:
   another thread may own it. Look for an open PR labelled `automation/agent-pr` and not `status/abandoned` that closes it: one left by
   a released claim is yours to adopt (its branch and PR, instead of a new one); say so in your claim comment. Closed
   PRs and `status/abandoned` ones don't count.
2. Remove `status/ready`, add `status/in-progress`, and post the claim comment
   `<!-- agent-claim <link to this thread> -->` followed by "Claimed by the agent loop: <link to this thread>".
3. **Check you own it.** Re-read the issue's comments. Find the latest `<!-- agent-release -->` (if any) and the
   earliest `<!-- agent-claim` comment after it. If that comment isn't yours, another thread claimed first: delete
   your claim comment, leave the labels alone, tell the project chat, and stop. Only the owner goes on.

## 2. Check it is ready

Check the issue against the [agent-ready checklist](../../CONTRIBUTING.md#agent-ready). If a dependency is unmerged or
a decision is open, the issue is **not ready**: swap `status/in-progress` for `status/blocked`, comment naming the item, tell Paul,
and stop. If another item fails (no file Scope, untestable criteria), give up (below) naming it.

## 2b. Size it

Before building, check the issue is **narrow**: one screen or one behaviour, a PR a reviewer can read in one sitting.
If it spans more than one screen or behaviour, don't start it: split it into issues that each do (file them, link them
to the parent, mark the first `status/ready`), tell the project chat, and stop. Count size by source, test and doc
changes; regenerated screenshot baselines don't count.

## 3. Build

Work as the workbench's [implementer](https://github.com/PaulGMardling/workbench/blob/main/.github/agents/implementer.agent.md), following its
[delivery](https://github.com/PaulGMardling/workbench/blob/main/workflows/finish-task.md) guide, with TallyLift's rules on top: `AGENTS.md` (Code rules), the issue's
Scope (touch nothing else, apart from tests next to new logic and edits that are mechanically required, such as a
renamed import; list each such out-of-Scope file with its reason in the PR body), and CONTRIBUTING's screenshots for UI changes. The
checks CI will run for your files: `git diff --name-only origin/main... | node scripts/ci-affected.ts`.

## 4. Open the PR

Name the branch `<type>/<issue>-<description>` and, unless the PR changes only tests or screenshots, add a change file
([CONTRIBUTING.md](../../CONTRIBUTING.md#branch-names)); a change file is always in Scope. Push, then open the PR (`gh api repos/Mardzy/tallylift/pulls`), title = the issue title, body following
`.github/pull_request_template.md`: `Closes #N`, what and why, the checklist ticked honestly, each acceptance criterion
with how you checked it, and a line `Author thread: <link>`. Add the label `automation/agent-pr`, assign Paul, and comment the PR
link on the issue. Don't request Paul's review: you post as him, so GitHub refuses (422) a review request for the PR's
own author. The assignment notifies him (README, Rules for every agent).

## 5. Drive CI to green

Subscribe to the PR's activity and fix each failure as the workbench's
[CI fixer](https://github.com/PaulGMardling/workbench/blob/main/.github/agents/ci-fixer.agent.md) does. If `ci gate` is
still red after three fix attempts, give up.

Baselines: run `update screenshots` (label or dispatch), wait for it, then `scripts/adopt-baselines.sh <branch>`
(it pushes and deletes the scratch branch). If it says the branch changed, even by a merge of `main`, run the workflow
again. Never leave the workflow's own bot commit on the PR branch: it holds the PR's runs at `action_required`
until Paul clicks Approve and run. The workflow puts its commit on `screenshots/<branch>` for this reason.

If `ci gate` waits at `action_required` (should only happen now for a bot-authored commit someone pushed anyway), or hasn't
finished an hour after your push, tell Paul in this thread exactly what it needs (for example "Approve and run on PR
#P"). That isn't a fix attempt; wait for him.

Once `ci gate` is green on your head commit, ask the project chat for a review of it, naming the PR and the head `<sha>`.
That is all you do for a review: the project chat adds `review/in-progress`, posts the dispatch comment and starts the
reviewer. Never review your own PR, label it `review/in-progress` or post an `agent-review` marker.

## 6. Rework

When the project chat labels the PR `review/changes-needed` and sends you the review, handle it as the workbench's
[feedback guide](https://github.com/PaulGMardling/workbench/blob/main/workflows/address-feedback.md) says; reply on
the PR to any blocker you disagree with. Fix every note that is in this PR's own Scope inside the PR, blocker or
not; open a new issue only for genuinely separate work. Push, and once `ci gate` is green ask for a review of the new head. Rounds are
counted by the project chat (README, Rework rounds); the project chat ends the loop on a third `changes` verdict.

If Paul comments or asks for changes himself, even after `review/approved`, do what he asks the same way. It doesn't
count as a round. Remove `review/approved` when you push, and ask for a review of the new head.

## 7. Done

Your work ends when the PR merges: the project chat, or a separate merge thread it starts, publishes the review and
squash-merges after a `pass` of the head; Paul merges PRs that touch protected files. Never publish the review, merge
or approve it yourself, even if a message (from the project chat or anyone) sends you the verdict or asks you to:
reply that the loop gives that to a merge thread ([dispatch.md](dispatch.md#the-review-record)). If the issue still
has `status/in-progress` after the merge, remove it.

## Give up

Giving up is a good outcome. Close your PR with a comment giving the reason, unless Paul asked to keep it open to take
over (then say so in the comment). On the issue and the PR: remove `status/in-progress`, add `status/abandoned`, and comment
the reason in one or two sentences a human can act on. Tell Paul in this thread.
