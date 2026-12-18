# Agent loop

How an `agent-ready` issue becomes a reviewed, merged PR (#67), and how every other PR is reviewed and merged. Every agent is a Claude thread in Paul's Claude project for
TallyLift; nothing runs in GitHub Actions except CI. GitHub holds the state, in labels and marker comments, so any
thread can pick up where another stopped. How each role works (implementing, fixing CI, reviewing, handling feedback)
comes from the [workbench](https://github.com/PaulGMardling/workbench/blob/main/readme.md); these files add only TallyLift's pipeline: dispatch, claiming, labels,
publication and limits. The links point at the workbench's `main` on purpose, so improvements there apply
here without a TallyLift PR; pin a commit in the links if that ever needs to stop.

| Step | Who | GitHub state after |
|---|---|---|
| 1. Dispatch | The project chat, only when Paul says "start N" ([dispatch.md](dispatch.md)). The label alone starts nothing | — |
| 2. Claim | A new **author** thread ([author.md](author.md)) | issue: `agent-working`, claim comment |
| 3. Build | The author thread: its own branch, change, checks, PR, CI to green | PR: `agent`, `Closes #N` |
| 4. Review | A new **reviewer** thread ([reviewer.md](reviewer.md)), dispatched by the project chat for one head commit | PR: `agent-reviewing`, dispatch comment |
| 5. Publish | The **project chat** posts the reviewer's findings and sets the verdict | PR: review comment, `agent-reviewed` or `agent-changes` |
| 6. Rework | The author thread, on `agent-changes` (at most 2 rounds, counted on the PR) | back to 4 |
| 7. Merge | The **project chat**, once the current head has a `pass` review and green `ci` (Paul doesn't merge) | PR squash-merged, issue closed |
| Give up | The author, or the project chat on a third `changes` verdict | issue and PR: `agent-failed`, PR closed, comment with the reason |
| Not ready | The author, when the issue fails the agent-ready checklist on a dependency or decision | issue: `blocked`, comment naming the item |
| Recover | The project chat, with Paul's OK ([dispatch.md](dispatch.md#recover-an-abandoned-claim)) | issue back to `agent-ready` |

## Labels

| Label | On | Means |
|---|---|---|
| `agent-ready` | issue | Passes the [agent-ready checklist](../../CONTRIBUTING.md#agent-ready); waiting for Paul's "start N" |
| `agent-working` | issue | Claimed: the author thread named in the winning claim comment owns it. Replaces `agent-ready` |
| `agent` | PR | Opened by the loop |
| `agent-reviewing` | PR | A reviewer thread is reviewing the head commit named in the dispatch comment |
| `agent-reviewed` | PR | The review of the current head passed: ready for Paul to merge. Removed by any push of new work (see Reviews and pushes) |
| `agent-changes` | PR | The review found blockers; the author is reworking |
| `agent-failed` | issue or PR | An agent gave up and closed its PR; the comment says why. To retry, a human fixes the issue, removes `agent-failed` and adds `agent-ready` |
| `blocked` | issue | Not ready: a dependency or decision is missing (CONTRIBUTING). Fix it, then relabel `agent-ready` |

## Marker comments

Hidden markers at the start of a comment make state that labels can't hold checkable. `<thread>` is the thread's link.

| Marker | Posted by | Means |
|---|---|---|
| `<!-- agent-claim <thread> -->` | author, on the issue | This thread claims the issue. The earliest claim since the issue last became `agent-ready` wins |
| `<!-- agent-release -->` | project chat, on the issue | Paul released an abandoned claim; earlier claims no longer count |
| `<!-- agent-review-dispatched <sha> <thread> -->` | project chat, on the PR | A reviewer thread was started for head commit `<sha>` |
| `<!-- agent-review <sha> <verdict> -->` | project chat, as a PR **review** (`pulls/<P>/reviews`) | The published review of commit `<sha>`; `<verdict>` is `pass` or `changes` |

## Every PR, not only the loop's

Paul decided (2026-12-18): every PR into `main` gets an adversarial review from a reviewer thread, and a `pass` merges
it without him. So any thread that opens a PR, loop or not, asks the project chat for a review once `ci` is green on
its head, and the project chat dispatches, publishes and merges it the same way. A PR with no `agent-ready` issue is
judged against its own description and any issue it links; the rework limit applies only to `agent` PRs.

## Rework rounds

A round is one published review with verdict `changes`, counted from the PR's `<!-- agent-review <sha> changes -->`
reviews, so any thread can count them. The author reworks after the first and the second; a third `changes` verdict
ends the loop: the project chat gives up on the author's behalf. Rework Paul asks for himself doesn't count.

## Reviews and pushes

A review covers exactly the commit it names. Any push of new work to an `agent` PR removes `agent-reviewed`, and that
head needs its own review. One exception: a merge of `main` into the branch with no conflicts (GitHub's **Update
branch**, needed because the ruleset requires up-to-date branches) keeps the review, when the new head is a merge
commit whose first parent is the reviewed commit and whose second parent is on `main`.

## Who may do what

| Role | May | Never |
|---|---|---|
| Author thread | Claim, push its branch, open, update and (on giving up) close its PR, the `agent` / `agent-working` / `agent-failed` / `blocked` labels, remove `agent-reviewed` | Review its own PR, merge, approve |
| Reviewer thread | Read. It is the workbench's read-only reviewer: it returns findings to the project chat | Post, comment, label, push, approve |
| Project chat | Start threads, dispatch and publish reviews, the `agent-reviewing` / `agent-reviewed` / `agent-changes` labels, squash-merge a PR whose current head has a `pass` review and green `ci`, give up on a third `changes` verdict, release claims with Paul's OK | Approve, merge anything else, edit a PR's code |
| Paul | Say "start N", release claims, overrule anything | — |

Paul's "start N" is the authority for the whole loop on that issue. His standing decision of 2026-12-18 is the authority
for reviewing and merging every PR.

## Rules for every agent

- One issue per author thread, one PR per issue. Touch only the issue's Scope.
- Agents never approve, change repository settings, set labels other than the ones above, or push to `main`. Only the
  project chat merges, and only as Dispatch says.
- Never skip, disable or loosen a test to get green.
- A `pass` review on the current head with green `ci` merges the PR; Paul doesn't need to. He can still stop any PR
  by commenting on it or telling the project chat.
- Never turn on GitHub's auto-merge, for the repository or for a PR (Paul: "that's dangerous"). The project chat
  merges each PR itself, after the checks in [dispatch.md](dispatch.md#merge).
