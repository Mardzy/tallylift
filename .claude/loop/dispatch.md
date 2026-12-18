# Agent loop: dispatch

For the project chat (the coordinator), on the hourly check or when Paul asks. Read [README.md](README.md) first.
Do each step with `gh api` against `Mardzy/tallylift`. Start nothing when there is nothing to do, and say nothing to
Paul unless something changed.

1. **New work.** Open issues labelled `agent-ready`, not `agent-working`, `blocked`, `epic` or `agent-failed`:
   `gh api -X GET repos/Mardzy/tallylift/issues -f labels=agent-ready -f state=open`.
   For each (oldest first, at most 2 at a time), start one author thread with the note: "Work issue #N in
   Mardzy/tallylift as the author in the agent loop. Follow `.claude/loop/author.md` on `main`."
2. **Reviews.** Open PRs labelled `agent`, without `agent-reviewed`, `agent-changes` or `agent-failed`, whose head
   commit's `ci` check run is `success` and that have no review comment for that head commit (the comment starts
   with `<!-- agent-review <sha> -->`). For each, start one reviewer thread with the note: "Review PR #P in
   Mardzy/tallylift as the reviewer in the agent loop. Follow `.claude/loop/reviewer.md` on `main`." Never send the
   review to the thread that wrote the PR.
3. **Stalled.** An issue `agent-working` for more than a day with no PR, or a PR `agent-changes` for more than a day
   with no new commit: tell Paul in one line, with links.
