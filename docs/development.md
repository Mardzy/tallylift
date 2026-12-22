# Development

Everything technical about TallyLift lives here and in the docs it links to. The [README](../README.md) is the product
pitch.

TallyLift is a Tauri 2 shell (Mac and Android) around a React UI that started as the `training` repo's `coach-ui`. It
reads and writes the coach plugin's markdown data folder, the same one the coach plugin uses, so a set logged in the
app is a line the coach can read, and the coach's next plan shows up in the app.

## Quick start

```sh
pnpm install
pnpm web         # http://localhost:5173
pnpm storybook   # http://localhost:6006, the component stories (theme and left-handed in the toolbar)
```

The browser demo runs on fake sample data (athlete "Sam"), kept in your browser's localStorage. Nothing is written to
disk; clear the site's data to reset it. First time with pnpm or Node? See [CONTRIBUTING.md](../CONTRIBUTING.md#setup).

`pnpm build-storybook` writes `storybook-static/` (with `index.json`, the list of stories). Viewports are the visual
tests' sizes (`e2e/visual/sizes.ts`).

## Not yet built

Rest timer, gym profiles, sync.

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
