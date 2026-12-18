# Agent loop

How an `agent-ready` issue becomes a reviewed PR (#67). Every agent is a Claude thread in Paul's Claude project for
TallyLift; nothing runs in GitHub Actions except CI. GitHub holds the state, in labels, so any thread can pick up where
another stopped. How each role works (implementing, fixing CI, reviewing, handling feedback) comes from the
[workbench](https://github.com/PaulGMardling/workbench/blob/main/readme.md); these files add only TallyLift's pipeline: dispatch, claiming, labels and limits.

| Step | Who | GitHub state after |
|---|---|---|
| 1. Dispatch | The project chat, when Paul says "start N" ([dispatch.md](dispatch.md)). The label alone starts nothing | — |
| 2. Claim | A new **author** thread ([author.md](author.md)) | issue: `agent-working`, comment linking the thread |
| 3. Build | The author thread: branch, change, checks, PR, CI to green | PR: `agent`, `Closes #N` |
| 4. Review | A new **reviewer** thread ([reviewer.md](reviewer.md)), started by the project chat when the author reports `ci` green | PR: review comment, `agent-reviewed` or `agent-changes` |
| 5. Rework | The author thread, when the reviewer asks for changes (at most 2 rounds) | back to 4 |
| 6. Merge | **Paul** | issue closed by the PR |
| Give up | Any agent, at any step | issue: `agent-failed`, comment with the reason |

## Labels

| Label | On | Means |
|---|---|---|
| `agent-ready` | issue | Passes the [agent-ready checklist](../../CONTRIBUTING.md#agent-ready); waiting for an agent |
| `agent-working` | issue | Claimed: an author thread owns it (the comment says which). Replaces `agent-ready` |
| `agent` | PR | Opened by the loop |
| `agent-reviewed` | PR | The reviewer passed it: ready for Paul to merge |
| `agent-changes` | PR | The reviewer found blockers; the author is reworking |
| `agent-failed` | issue or PR | An agent gave up; the comment says why. A human fixes the issue, then relabels it `agent-ready` |

## Rules for every agent

- One issue per author thread, one PR per issue. Touch only the issue's Scope.
- The reviewer is a different thread from the author and never edits the branch.
- Agents never merge, approve, change repository settings or labels other than the ones above, or touch `main`.
- Never skip, disable or loosen a test to get green.
- Humans merge. Auto-merge for low-risk PRs comes later (#67, last criteria) and needs Paul's go-ahead.
