# Labels

Every label is `family/value` (lowercase, hyphens inside values), with GitHub's own community labels left as they are. One value per family on an item, except `area/`. Each label has a description in the repository's Labels page.

| Family | Values | Use |
|---|---|---|
| `kind/` | `feature`, `bug`, `docs`, `chore`, `test`, `epic`, `revert` | What sort of change. (`kind/revert` takes effect in phase 2: until then `scripts/auto-revert.ts` still creates `revert`.) Drives the [release notes](releasing.md#release-notes) (`.github/release.yml`). |
| `area/` | `testing`, `data`, `plan`, `train`, `results`, `library`, `profile`, `shell`, `native`, `release` | Which part of the app owns the files (the "silo" in [CONTRIBUTING.md](../CONTRIBUTING.md)). Omit for work that is not an area (CI, docs). |
| `priority/` | `must-have`, `should-have`, `backlog` | How much the first release needs it. |
| `accessibility`, `dependencies`, `question`, `duplicate`, `invalid`, `wontfix`, `good first issue`, `help wanted` | | GitHub's defaults (and Dependabot's), unchanged. |

The agent-loop workflow labels (`agent-ready`, `agent-working`, `agent-reviewing`, `agent-reviewed`, `agent-changes`, `agent-failed`, `agent`, `blocked`, `hold`, `update-screenshots`, `stale-branch-cleanup`) keep their names for now; they are documented in [.claude/loop/README.md](../.claude/loop/README.md) and will move into `status/`, `review/`, `automation/` and `do-not-merge/` in later phases.
