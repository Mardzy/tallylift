# TallyLift

A training log app (Tauri 2, React, Fluent UI v9) that reads and writes the coach plugin's markdown data folder.
This file is a map, not a manual: follow the links, read the code, and decide how to work.

## Where to look

| Need | Look in |
|---|---|
| What the app is, quick start | [README.md](README.md) |
| Silos, which files each owns, issues, branch and PR flow, what done means | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Open work | GitHub issues, by label: `silo:*`, `type:*`, `agent-ready`, `blocked` |
| Data folder and file formats | [docs/data-format.md](docs/data-format.md), [lib/store/CONTRACT.md](lib/store/CONTRACT.md) |
| Parsers, store, plan engine | [lib/README.md](lib/README.md) |
| Screens and routes | [src/README.md](src/README.md) |
| Unit tests | [test/README.md](test/README.md) |
| End-to-end and visual tests | [e2e/README.md](e2e/README.md) |
| Desktop and Android | [src-tauri/README.md](src-tauri/README.md) |
| CI jobs and how to run each one locally | [.github/README.md](.github/README.md) |
| Commands | `package.json` scripts |

## Checking your work

CI is the bar. Every job has a local command in [.github/README.md](.github/README.md#checks); one silo's e2e is
`pnpm e2e --grep @<tag>` (tags in [e2e/README.md](e2e/README.md#specs-by-silo)).

## Boundaries

- No real training data in this repo: [Sample data](docs/data-format.md#sample-data).
- Stay inside your issue's Scope. Anything another silo needs goes on that silo's issue.
- A UI change's PR embeds before and after screenshots, and visual baselines change only through the
  `update screenshots` workflow: [CONTRIBUTING.md](CONTRIBUTING.md#how-to-work-an-issue).
- The data format is shared with the coach plugin: changes follow [lib/store/CONTRACT.md](lib/store/CONTRACT.md).
