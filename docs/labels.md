# Labels

Every label is `family/value` (lowercase, hyphens inside values), with GitHub's own community labels left as they are. One value per family on an item, except `area/`. Each label has a description in the repository's Labels page.

Adding a label that doesn't exist creates it through the API, so check the name against this table before you add it. The only review labels are the three below: a review that passes is `review/approved`, and one that finds blockers is `review/changes-needed`.

| Family | Values | Use |
|---|---|---|
| `kind/` | `feature`, `bug`, `docs`, `chore`, `test`, `epic`, `revert` | What sort of change. Drives the [release notes](releasing.md#release-notes) (`.github/release.yml`). |
| `area/` | `testing`, `data`, `plan`, `train`, `results`, `library`, `profile`, `shell`, `native`, `release`, `ci` | Which part of the app owns the files (the "silo" in [CONTRIBUTING.md](../CONTRIBUTING.md)). `ci` is for CI work; omit for work that is not an area (docs). |
| `priority/` | `must-have`, `should-have`, `backlog` | How much the first release needs it. |
| `status/` | `ready`, `in-progress`, `blocked`, `abandoned` | Where an issue is in the agent loop ([.claude/loop/README.md](../.claude/loop/README.md)). |
| `review/` | `in-progress`, `approved`, `changes-needed` | Where a PR's agent review stands. |
| `do-not-merge/` | `hold` | Paul's stop: nobody merges this PR while it is on. |
| `automation/` | `agent-pr`, `stale-branch-cleanup`, `update-screenshots` | `agent-pr`: a PR opened by the agent loop (agent-guard limits apply; formerly `agent`). `stale-branch-cleanup`: a closed draft PR opened only so its stale branch can be deleted. `update-screenshots`: runs the screenshot workflow on the PR. |
| `accessibility`, `dependencies`, `question`, `duplicate`, `invalid`, `wontfix`, `good first issue`, `help wanted` | | GitHub's defaults (and Dependabot's), unchanged. |

The workflow and `release.yml` accept the old name `update-screenshots` as well, so an old reference keeps working.
