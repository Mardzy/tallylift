# Agent loop: dispatch

For the project chat (the coordinator). Read [README.md](README.md) first; check and change state with `gh api`
against `Mardzy/tallylift`. Nothing runs on a schedule: Paul decided (2026-12-18) that work starts only when he asks,
for example "start 67", and that "start N" authorises the whole loop on that issue. Handle one request at a time, and
re-read GitHub state just before each change: this chat is the only dispatcher, so checking first is what keeps
threads from doubling up.

## Start an issue

On "start N": if issue N is labelled `agent-ready` and not `agent-working`, `blocked` or `epic`, start one author
thread with the note: "Work issue #N in Mardzy/tallylift as the author in the agent loop. Follow
`.claude/loop/author.md` on `main`." If it isn't `agent-ready`, tell Paul which
[agent-ready](../../CONTRIBUTING.md#agent-ready) item is missing. If it is `agent-working`, check the claim instead
(below). "start" with no number: list the open `agent-ready` issues and ask which.

## Dispatch a review

For **every** PR into `main`, not only `agent` ones: when the thread that opened it asks, or Paul does. For PR P with head commit `<sha>` (`pulls/P` → `head.sha`):

1. Dispatch only if all hold:
   - P is open, targets `main`, and isn't labelled `agent-reviewing` or `agent-failed`;
   - `<sha>` hasn't been reviewed: no `<!-- agent-review <sha>` review (`pulls/P/reviews`), and `<sha>` isn't a clean
     merge of `main` on top of a reviewed commit (README, Reviews and pushes). Go by the marker for the current head,
     never by the `agent-reviewed` label: if the label is on but the head isn't reviewed, remove it;
   - the **latest** `ci` check run on `<sha>` (`commits/<sha>/check-runs?check_name=ci`, newest `started_at`) is
     `completed` with `success`. A run still queued or in progress, or a re-run under way, means wait: say so and
     dispatch when the author asks again;
   - P has no `<!-- agent-review-dispatched <sha>` comment (`issues/P/comments`).
2. Remove `agent-changes` if present, add `agent-reviewing`, and comment
   `<!-- agent-review-dispatched <sha> <thread link> -->` with "Review of <short sha> started: <thread link>".
3. Start one reviewer thread with the note: "Review PR #P at commit <sha> in Mardzy/tallylift as the reviewer in the
   agent loop. Follow `.claude/loop/reviewer.md` on `main`. Return your findings to me; post nothing." Never send a
   review to the thread that wrote the PR.

## Publish a review

When the reviewer returns its findings for PR P at `<sha>`, just before posting:

1. Re-read P's head and the latest `ci` run on it. If the head is no longer `<sha>` (and not a clean merge of `main` on
   it), or `ci` on it isn't green, publish nothing: remove `agent-reviewing`, tell the author, and dispatch again for
   the new head once its `ci` is green.
2. Verdict `cannot-review`: remove `agent-reviewing` and tell Paul why, with links. Publish nothing.
3. Otherwise post one PR review (`pulls/P/reviews`) with event `COMMENT` and `commit_id` = `<sha>`, body
   `<!-- agent-review <sha> <verdict> -->` followed by the reviewer's body as returned, unedited.
4. `pass`: swap `agent-reviewing` for `agent-reviewed`, then merge (below).
5. `changes`: for an `agent` PR, count its `changes` reviews, this one included (README, Rework rounds). Up to two, swap
   `agent-reviewing` for `agent-changes` and send the author thread named in the PR body the review link. On the
   third, give up on the author's behalf as `author.md` describes (close the PR, `agent-failed` on issue and PR, the
   reason) and tell Paul and the author. For any other PR, label it `agent-changes` and send the review to the author
   thread named in its body (or to Paul if there is none).

A reviewer thread that ends without findings, or hasn't returned within a day: remove `agent-reviewing`, say so in a
PR comment, and dispatch again.

## Merge

Paul decided (2026-12-18) that a `pass` merges the PR without him. GitHub's auto-merge is never used: the project chat
merges each PR itself. Merge PR P only when all of these hold, re-read just before:

- **Reviewed head.** P's head is the reviewed `<sha>`, or a clean merge of `main` on it as README (Reviews and
  pushes) defines it, with the tree check run; and P has a `<!-- agent-review <sha> pass -->` review.
- **Checks.** On the head, the latest `ci` run and the latest `agent-guard` run are both `completed` with `success`.
  If P touches `src-tauri/`, `package.json` or `pnpm-lock.yaml`, the latest `cargo-check` run is green too. A missing
  `agent-guard` run counts as not green: until `agent-guard` is on `main` and reports on every PR (#68), Paul merges.
- **Not protected.** P touches none of `.github/`, `.claude/`, `scripts/`, `AGENTS.md`, `CONTRIBUTING.md`, or an issue
  it closes lists every such path it touches in its Scope (README, Protected paths). Otherwise tell Paul it's reviewed
  and his to merge.
- **Not held.** P isn't a draft, has no `hold` or `agent-failed` label, and Paul hasn't asked in the project to hold
  it. GitHub comments don't count either way (README, Rules).

Then squash-merge with `PUT pulls/P/merge`, `merge_method=squash` and `sha` = the head you checked (GitHub refuses if
the head moved). If GitHub refuses because the branch is out of date, update it (`PUT pulls/P/update-branch`), run
the tree check on the new head, and merge once its checks are green. A conflict goes back to the author thread named
in the PR body (or to Paul if there is none). Then tell Paul in one line, with the link. Never merge in any other case,
and never approve.

## Recover an abandoned claim

When "start N" hits an `agent-working` issue, or Paul asks for status:

1. Find the owning thread from the winning claim comment (README, Marker comments) and read its state, the issue's
   open PR (if any) and their latest activity.
2. The claim is **live** if the thread is working or waiting on Paul, or its PR or thread had activity in the last
   day. Tell Paul it is in progress, with links, and do nothing else.
3. Otherwise it is **abandoned** (the thread stopped, failed or finished without a PR, can't be read, or nothing moved
   for a day and a message to it gets no answer). Tell Paul what you found and ask whether to release it.
4. Only on Paul's yes: comment `<!-- agent-release -->` with "Claim released by Paul: <reason>", swap
   `agent-working` for `agent-ready`, and remove `agent-reviewing` / `agent-changes` from its PR. Leave an open PR
   open: the next author thread adopts it (its branch and PR) instead of starting a second one, and says so in its
   claim comment. Then start it if Paul said "start N".
