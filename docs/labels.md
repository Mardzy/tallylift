# Labels

Every label is `family/value` (lowercase, hyphens inside values), with GitHub's own community labels left as they are. One value per family on an item, except `area/`. Each label has a description in the repository's Labels page.

| Family | Values | Use |
|---|---|---|
| `kind/` | `feature`, `bug`, `docs`, `chore`, `test`, `epic`, `revert` | What sort of change. Drives the [release notes](releasing.md#release-notes) (`.github/release.yml`). |
| `area/` | `testing`, `data`, `plan`, `train`, `results`, `library`, `profile`, `shell`, `native`, `release` | Which part of the app owns the files (the "silo" in [CONTRIBUTING.md](../CONTRIBUTING.md)). Omit for work that is not an area (CI, docs). |
| `priority/` | `must-have`, `should-have`, `backlog` | How much the first release needs it. |
| `status/` | `ready`, `in-progress`, `blocked`, `abandoned` | Where an issue is in the agent loop ([.claude/loop/README.md](../.claude/loop/README.md)). |
| `review/` | `in-progress`, `approved`, `changes-needed` | Where a PR's agent review stands. |
| `do-not-merge/` | `hold` | Paul's stop: nobody merges this PR while it is on. |
| `automation/` | `stale-branch-cleanup` | A closed draft PR opened only so its stale branch can be deleted. |
| `accessibility`, `dependencies`, `question`, `duplicate`, `invalid`, `wontfix`, `good first issue`, `help wanted` | | GitHub's defaults (and Dependabot's), unchanged. |

Still on their old names until phase 4: `agent` (marks an agent's PR) and `update-screenshots` (runs the screenshot workflow); they become `automation/agent-pr` and `automation/update-screenshots`.
