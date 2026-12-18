# Agent loop: dispatch

For the project chat (the coordinator). Nothing runs on a schedule: Paul decided (2026-12-18) that work starts only
when he asks, for example "start 67". Read [README.md](README.md) first. Check with `gh api` against
`Mardzy/tallylift`.

1. **"start N".** If issue N is labelled `agent-ready` and not `agent-working`, `blocked` or `epic`, start one author
   thread with the note: "Work issue #N in
   Mardzy/tallylift as the author in the agent loop. Follow `.claude/loop/author.md` on `main`."
   If it isn't `agent-ready`, tell Paul which [agent-ready](../../CONTRIBUTING.md#agent-ready) item is missing instead.
   "start" with no number: list the open `agent-ready` issues and ask which.
2. **Reviews.** When an author thread reports its PR green, or Paul asks for a review: take each open PR labelled `agent`
   without `agent-reviewed`, `agent-changes` or `agent-failed`, whose head commit's `ci` check run is `success` and
   that has no review comment for that head commit (the comment starts with `<!-- agent-review <sha> -->`). For each,
   start one reviewer thread with the note: "Review PR #P in
   Mardzy/tallylift as the reviewer in the agent loop. Follow `.claude/loop/reviewer.md` on `main`." Never send the
   review to the thread that wrote the PR.
3. **Stalled.** When Paul asks for status, flag an issue `agent-working` for more than a day with no PR, or a PR `agent-changes` for more than a day
   with no new commit, in one line each, with links.
