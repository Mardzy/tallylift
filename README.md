# TallyLift

**Log sets fast. Your data stays yours.**

TallyLift is a training log for your phone and desktop. Your workouts live in a folder of plain markdown files, the
same data folder the coach plugin uses, so a set you log in the gym is a line your coach can read, and the coach's
next plan shows up in the app. The app is a Tauri 2 shell (Mac and Android) around a React UI that started as the
`training` repo's `coach-ui`.

<p>
  <img src="e2e/visual/__screenshots__/train-set-logged-light.png" alt="Train: logging set 2 of a lat pulldown" width="23%">
  <img src="e2e/visual/__screenshots__/results-dark-left.png" alt="Results: every logged day, in dark mode, left-handed" width="23%">
  <img src="e2e/visual/__screenshots__/exercises-light.png" alt="The exercise library with search and filters" width="23%">
  <img src="e2e/visual/__screenshots__/splits-dark-left.png" alt="Splits: the active split, its rotation and sessions" width="23%">
</p>

_Screens from the visual tests, in light and in dark + left-handed. They update whenever the baselines do._

## Key features

- **Train**: today's session, with last time's sets and today's targets for every set. Log each set, edit or
  delete it, mark an exercise done.
- **Your split**: build one with a short wizard, edit sessions and their rotation, or start a one-off workout.
- **Results**: every past day, opened in the same view as today.
- **Exercise library**: search names, aliases, equipment and muscles.
- **Profile**: bodyweight and body measurements over time, in metric or imperial.
- **Dark mode and left-handed mode**, and it works offline.
- **Plain files you own**: markdown in a folder you pick (desktop) or app storage (Android). No account, no server.

Not yet: rest timer, gym profiles, sync.

## Quick start

```sh
pnpm install
pnpm web     # http://localhost:5173
```

The browser demo runs on fake sample data (athlete "Sam"), kept in your browser's localStorage. Nothing is written to
disk; clear the site's data to reset it. First time with pnpm or Node? See [CONTRIBUTING.md](CONTRIBUTING.md#setup).

## Learn more

| Doc | What it covers |
|---|---|
| [docs/data-format.md](docs/data-format.md) | The data folder, its files, and how it matches the coach plugin |
| [src/README.md](src/README.md) | Screens, routes and which silo owns each file |
| [lib/README.md](lib/README.md) | Parsers, store and plan engine; how `lib/` relates to `coach-ui/lib` |
| [test/README.md](test/README.md) | Unit tests |
| [e2e/README.md](e2e/README.md) | End-to-end and visual tests, updating screenshots |
| [src-tauri/README.md](src-tauri/README.md) | Desktop and Android: run, troubleshoot, known risks |
| [.github/README.md](.github/README.md) | CI checks, the command to run each locally, updating screenshots, branch protection |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Silos, issues, branches and what "done" means |
