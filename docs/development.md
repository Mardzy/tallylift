# Development

Everything technical about TallyLift lives here and in the docs it links to. The [README](../README.md) is the product
pitch.

TallyLift is a Tauri 2 shell (Mac and Android) around a React UI that started as the `training` repo's `coach-ui`. It
reads and writes the coach plugin's markdown data folder, the same one the coach plugin uses, so a set logged in the
app is a line the coach can read, and the coach's next plan shows up in the app.

## Quick start

```sh
pnpm install
pnpm web     # http://localhost:5173
```

The browser demo runs on fake sample data (athlete "Sam"), kept in your browser's localStorage. Nothing is written to
disk; clear the site's data to reset it. First time with pnpm or Node? See [CONTRIBUTING.md](../CONTRIBUTING.md#setup).

## Not yet built

Rest timer, gym profiles, sync.

## Dependabot

`.github/dependabot.yml` opens at most one grouped PR (minor and patch) per week for npm and one for GitHub Actions,
and a separate PR for each major version. Updates wait 7 days after release, like `minimumReleaseAge`. The PRs are
labelled `dependencies`, never `agent`, and change `package.json` and the lockfile, so `agent-guard` only lists the
protected files and Paul merges them.

Threads may steer a **Dependabot-authored** PR by posting a comment on it
(`gh api repos/Mardzy/tallylift/issues/<n>/comments -f body='@dependabot rebase'`):

| Comment | Use when |
|---|---|
| `@dependabot rebase` | The PR is behind `main` or has a conflict |
| `@dependabot recreate` | The PR was edited by hand or rebase fails; it rebuilds the PR from scratch (drops manual commits) |
| `@dependabot show <dependency> ignore conditions` | Check what is already ignored before ignoring more |
| `@dependabot ignore this major version`, `ignore this minor version`, `ignore this dependency` | The update is wrong for us; say why in the PR first |
| `@dependabot close` | The PR is not wanted; also stops Dependabot reopening it |

These commands work only on PRs Dependabot opened. They do nothing on our own agent branches: for those, merge `main`
into the branch. Don't push commits to a Dependabot branch (it stops rebasing it); fix breakage in a separate PR.

## Learn more

| Doc | What it covers |
|---|---|
| [data-format.md](data-format.md) | The data folder, its files, and how it matches the coach plugin |
| [../src/README.md](../src/README.md) | Screens, routes and which silo owns each file |
| [../lib/README.md](../lib/README.md) | Parsers, store and plan engine; how `lib/` relates to `coach-ui/lib` |
| [../test/README.md](../test/README.md) | Unit tests |
| [../e2e/README.md](../e2e/README.md) | End-to-end and visual tests, updating screenshots |
| [../src-tauri/README.md](../src-tauri/README.md) | Desktop and Android: run, troubleshoot, known risks |
| [../.github/README.md](../.github/README.md) | CI checks, the command to run each locally, updating screenshots, branch protection |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Silos, issues, branches and what "done" means |
