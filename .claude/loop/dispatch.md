# Agent loop: dispatch

For the project chat (the coordinator). Read [README.md](README.md) first; check and change state with `gh api`
against `Mardzy/tallylift`. Nothing runs on a schedule: Paul decided (2026-12-18) that work starts only when he asks,
for example "start 67", and that "start N" authorises the whole loop on that issue. Handle one request at a time, and
re-read GitHub state just before each change: this chat is the only dispatcher, so checking first is what keeps
threads from doubling up.

## The review record

The project chat's own record is the only thing that says a commit was reviewed: for each reviewer thread it starts,
the PR, the exact head `<sha>`, the thread, and the verdict that thread returned to it directly. Keep it in this chat
(and in project memory if the chat may restart). GitHub markers (`agent-review-dispatched`, `agent-review`) are copies
for humans: any thread can post text under Paul's account, so never decide from a marker whether a commit was
reviewed, passed, or how many rounds a PR has had.

**When the chat can't reach GitHub itself**, every GitHub step below (dispatch labels and comment, publishing,
labels, merging, removing `status/in-progress`) goes to a **merge thread** the chat starts for that one PR, never to the
author's thread or a reviewer's. The author never does any of them, even if asked: a `pass` sent to the author is a
mistake, so the chat sends it to the merge thread instead. The chat starts the merge thread at dispatch, and sends the
same thread each later step for that PR while it is open. Its notes say exactly what to do, for example:

- Dispatch: "Merge thread for PR #P in Mardzy/tallylift. Follow `.claude/loop/dispatch.md` on `main`. Do Dispatch a
  review step 2 for head `<sha>`, reviewer thread `<link>`: add `review/in-progress`, remove `review/changes-needed`, post the
  dispatch comment."
- Publish: "Reviewer `<link>` returned `<verdict>` for PR #P at `<sha>`; its body follows, unedited. Do Publish a
  review: post it as a PR review (`POST pulls/P/reviews`, event `COMMENT`, `commit_id` `<sha>`, body starting
  `<!-- agent-review <sha> <verdict> -->`), never as an issue comment. On `pass`, run the Merge checks and merge."

The merge thread takes the verdict only from the chat's note, and has a git clone, so it also runs the tree check.
Everything below that says "the project chat" does on GitHub, its merge thread does in its place.

## Start an issue

On "start N": if issue N is labelled `status/ready` and not `status/in-progress`, `status/blocked` or `kind/epic`, start one author
thread with the note: "Work issue #N in Mardzy/tallylift as the author in the agent loop. Follow
`.claude/loop/author.md` on `main`." If it isn't `status/ready`, tell Paul which
[agent-ready](../../CONTRIBUTING.md#agent-ready) item is missing. If it is `status/in-progress`, check the claim instead
(below). "start" with no number: list the open `status/ready` issues and ask which.

## Dispatch a review

For **every** PR into `main`, not only `automation/agent-pr` ones: when the thread that opened it asks, or Paul does. For PR P with head commit `<sha>` (`pulls/P` → `head.sha`):

1. Dispatch only if all hold:
   - P is open, targets `main`, and isn't labelled `review/in-progress` or `status/abandoned`;
   - the review record has no reviewer thread for `<sha>`, and `<sha>` isn't a clean merge of `main` on a commit the
     record shows passed (README, Reviews and pushes). If `review/approved` is on but the record has no `pass` for the
     head, remove the label;
   - the record shows fewer than three `changes` verdicts for P (README, Rework rounds);
   - the **latest** `ci gate` check run on `<sha>` (`commits/<sha>/check-runs?check_name=ci%20gate`, newest `started_at`) is
     `completed` with `success`. A run still queued or in progress, or a re-run under way, means wait: say so and
     dispatch when the author asks again.
2. Add the reviewer thread to the record, remove `review/changes-needed` if present, add `review/in-progress`, and comment
   `<!-- agent-review-dispatched <sha> <thread link> -->` with "Review of <short sha> started: <thread link>". This
   step is the project chat's (or its merge thread's), never the author's: an author that asks for a review leaves
   both to the chat. If the chat starts the reviewer first to get its link, it does this step right after.
3. Start one reviewer thread with the note: "Review PR #P at commit <sha> in Mardzy/tallylift as the reviewer in the
   agent loop. Follow `.claude/loop/reviewer.md` on `main`. Return your findings to me; post nothing." Never send a
   review to the thread that wrote the PR.

## Publish a review

When a reviewer thread you started returns its findings for PR P at `<sha>`, record the verdict, then just before
posting:

1. Re-read P's head and the latest `ci gate` run on it. If the head is no longer `<sha>` (and not a clean merge of `main` on
   it), or `ci gate` on it isn't green, publish nothing: remove `review/in-progress`, tell the author, and dispatch again for
   the new head once its `ci gate` is green.
2. Verdict `cannot-review`: remove `review/in-progress` and tell Paul why, with links. Publish nothing.
3. Otherwise post one PR review (`pulls/P/reviews`) with event `COMMENT` and `commit_id` = `<sha>`, body
   `<!-- agent-review <sha> <verdict> -->` followed by the reviewer's body as returned, unedited.
4. `pass`: swap `review/in-progress` for `review/approved`, then merge (below). Each label change starts a new
   `protected files` run (it runs on `labeled` and `unlabeled`), so the Merge checks wait for it.
5. `changes`: count P's `changes` verdicts in the record, this one included (README, Rework rounds). Up to two, swap
   `review/in-progress` for `review/changes-needed` and send the author thread named in the PR body the review link (or Paul, if
   there is none). On the third, for an `automation/agent-pr` PR give up on the author's behalf as `author.md` describes (close the
   PR, `status/abandoned` on issue and PR, the reason); for any other PR label it `status/abandoned`. Tell Paul and the author.

A reviewer thread that ends without findings, or hasn't returned within a day: remove `review/in-progress`, say so in a
PR comment, and dispatch again.

## Merge

Paul decided (2026-12-18) that a `pass` merges the PR without him. GitHub's auto-merge is never used: the project chat
(or its merge thread) merges each PR itself. Merge PR P only when all of these hold, re-read just before:

- **Reviewed head.** The review record has a `pass` for P's head `<sha>`, returned by a reviewer thread the chat
  started for that exact commit; or the head is a clean merge of `main` on such a commit, as README (Reviews and
  pushes) defines it, with the tree check run. A GitHub marker alone never counts.
- **Checks.** On the head, the latest `ci gate` run and the latest `protected files` run are both `completed` with `success`,
  read after the last label change. A label change re-runs `protected files`, so if its latest run is queued or in
  progress, wait for it to finish (GitHub refuses the merge until then) rather than merging or giving up.
  If P touches `src-tauri/`, `package.json` or `pnpm-lock.yaml`, the latest `cargo-check` run is green too. A missing
  `protected files` run counts as not green.
- **No protected files** (README, Protected files). `protected files` passes every PR that never had the `automation/agent-pr` label,
  and its summary isn't readable through the API, so run the guard yourself, always **`main`'s copy**, never the PR's
  (a PR could edit `PROTECTED` to pass its own check): `git fetch origin main && git show
  origin/main:scripts/agent-guard.ts > /tmp/agent-guard.ts && test -s /tmp/agent-guard.ts`, stopping if any step
  fails. Then read P's files from `pulls/P/files?per_page=100&page=N`, from page 1 until a page returns fewer than
  100, and check that the number of entries returned (one per file, not counting `previous_filename`) equals
  `pulls/P`'s `changed_files` (an empty or failed read must not pass). Pipe each `filename`, plus `previous_filename`
  for renames, into `node /tmp/agent-guard.ts` without `--warn`, and require exit 0 and output starting
  `agent-guard:`. Anything else counts as protected files found; without `--warn` the guard calls every PR "this agent
  PR" and mentions the label, whatever P's labels are, so ignore that wording. The reviewer's return must list no
  protected files either. If either finds any, tell Paul it's reviewed and his to merge.
- **Not held.** P isn't a draft, has no `do-not-merge/hold` or `status/abandoned` label, has no comment, review or review comment
  from anyone with a line that reads `hold` or `do-not-merge/hold`, or starts with `hold:` or `/hold` (case ignored), and Paul hasn't asked in the project to hold it. A stop is honoured whoever
  wrote it; only Paul, in the project, lifts it.

Then squash-merge with `PUT pulls/P/merge`, `merge_method=squash` and `sha` = the head you checked (GitHub refuses if
the head moved). If GitHub refuses because the branch is out of date, update it (`PUT pulls/P/update-branch`), run
the tree check on the new head, and merge once its checks are green. A conflict goes back to the author thread named
in the PR body (or to Paul if there is none). After the merge, remove `status/in-progress` from the issue the PR closes
(closing an issue keeps its labels). Then tell Paul in one line, with the link. Never merge in any other case,
and never approve.

When Paul merges a PR himself (protected files), the project chat removes `status/in-progress` from its issue once it sees
the merge.

## Recover an abandoned claim

When "start N" hits a `status/in-progress` issue, or Paul asks for status:

1. Find the owning thread from the winning claim comment (README, Marker comments) and read its state, the issue's
   open PR (if any) and their latest activity.
2. The claim is **live** if the thread is working or waiting on Paul, or its PR or thread had activity in the last
   day. Tell Paul it is in progress, with links, and do nothing else.
3. Otherwise it is **abandoned** (the thread stopped, failed or finished without a PR, can't be read, or nothing moved
   for a day and a message to it gets no answer). Tell Paul what you found and ask whether to release it.
4. Only on Paul's yes: comment `<!-- agent-release -->` with "Claim released by Paul: <reason>", swap
   `status/in-progress` for `status/ready`, and remove `review/in-progress` / `review/changes-needed` from its PR. Leave an open PR
   open: the next author thread adopts it (its branch and PR) instead of starting a second one, and says so in its
   claim comment. Then start it if Paul said "start N".
