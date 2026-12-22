# src/: screens and app shell

The React UI (Fluent UI components, themed in `theme.ts`). It gets all its data through [`data/`](#data) and never
touches files itself. Pure logic lives in [`lib/`](../lib/README.md).

**Layout is changing** ([#41](https://github.com/Mardzy/tallylift/issues/41)). New code goes in `app/`, `ui/`, `shared/`
and `features/<name>/` and follows the [Code rules](../AGENTS.md#code-rules) and [conventions](../docs/conventions.md).
The flat files described below are legacy: each cleanup slice rebuilds one feature under `features/` and deletes the
files it replaces. Don't add to them or copy their patterns.

## Screens and routes

Hash routes, so deep links and the browser's back button work with no router library. Every screen is one row in
[`routes.tsx`](routes.tsx): a path pattern (`splits/:session/edit`, `more/*`), the tab that stays highlighted, the
`parent` route Back goes up to, and what it renders. To add a screen, add a row to its feature's route module
(`features/<name>/routes.tsx`); the shell in [`app/shell/`](app/shell/) only resolves the hash. Old and unknown links are
replaced by `#/today` in the address bar, so back never lands on them (`REDIRECTS` in `routes.tsx`, which also moves
`#/profile/settings` to `#/more/settings`).

**Navigation** ([spec](../docs/design/flows/navigation.md)): Train (`#/today`), Results (`#/history`) and More
(`#/more`), as a bottom bar under 600 px, a rail on the left from 600 px and a labelled sidebar from 1024 px, where the
sidebar lists More's rows under *You*, *Training* and *App* and `#/more` goes to `#/profile`. Left-handed mode mirrors the
bar's order and puts the rail and sidebar on the right.

**Back goes up, not back.** Every screen below a destination has Back to its `parent` route; none of Train, Results, More
and (from 1024 px) the sidebar items has one. A screen with its own `TitleBar` sets `titled: true` on its route and reads
`back` from the route context; a legacy screen gets a Back bar from the shell until its feature is rebuilt.

- **Train** shows the active workout: one in progress, else today's planned session, else the next session of the
  split's rotation. The day picker opens any other day. From here you can also do a different session or log a
  workout for today only (Log a workout), which never changes the rotation or the saved sessions.
- **Results** lists every logged day, newest first; a day opens in the workout view.
- **More** (`features/more/`) is a list in three groups: **Profile** (`#/profile`: details, bodyweight, body
  measurements) and **Quick add** (`#/profile/quick-add`: log a set on any day); **Splits** (`#/splits`: sessions, their
  exercises and the rotation) and **Exercises** (`#/exercises`: search and edit the library); **Settings**
  (`#/more/settings`: theme, units, left-handed mode, data folder), **GitHub sync** (only while connected) and **About**
  (`#/more/about`, `features/about/`).
- `#/build` is the split builder and `#/splits/~popular` the guide to popular workout splits. The old `#/sessions` link redirects to Train.
- `#/more/settings/developer` turns [feature flags](../docs/conventions.md#feature-flags) on or off on this device. No menu links to it. A route with `flag:` in `routes.tsx` exists only while its flag is on.

### First run

A welcome screen, then a choice:

- **Build my split**: a short builder that writes `program.md` and today's planned session. Either you know how you want
  to train and make your own sessions, or you don't yet and start on one full body workout of 8 exercises. It never asks about experience and never recommends a split; `PopularSplits.tsx` explains the common ones and
  who they may suit, and any of them can be selected and then changed. A draft is saved on every change, so leaving at any step
  loses nothing.
- **Start empty**.
- **Try with sample data**.
- **Use an existing data folder** (desktop app only): pick a folder holding `.coach.json` and `athletes/`. To try it,
  copy `sample-data/` somewhere.

The choice is remembered. **Settings > Data folder** goes back to the welcome screen.

## Files by silo

Each silo owns its files; see [CONTRIBUTING.md](../CONTRIBUTING.md) for how silos work.

| Silo | Files |
|---|---|
| 0 Test harness | `main.tsx` (bundled fonts) |
| 1 Data and storage | `data/hooks.tsx`, `data/source.ts`, `data/sample.ts` |
| 3 Train | `Workout.tsx`, `TodayPlan.tsx`, `OneOff.tsx`, `LogSet.tsx` (Quick add), `components/PhoneSession.tsx`, `components/SessionSheet.tsx`, `components/ExerciseRow.tsx`, `components/SetCell.tsx` |
| 4 Results and review | `features/results/`, `HistoryScreen.tsx` (only `ReviewScreen` now), `pages/ReviewPage.tsx`, `components/Analysis.tsx`, `components/ReviewLifts.tsx`, `components/Proposals.tsx`, `components/Rules.tsx` |
| 5 Library, splits, first run | `ExercisesScreen.tsx`, `SessionsScreen.tsx` (Splits), `Wizard.tsx`, `PopularSplits.tsx`, `draft.ts`, `FirstRun.tsx`, `Onboarding.tsx` |
| 6 Profile, settings, units | `ProfileScreen.tsx`, `SettingsScreen.tsx`, `settings.ts`, `useDarkMode.ts`, `theme.ts` |
| 7 App shell | `app/shell/` (bar, rail, sidebar, Back), `features/more/`, `features/about/`, `routes.tsx`, `Page.tsx`, `toast.tsx`, `ConfirmDialog.tsx`, `components/Header.tsx`, `components/IconButton.tsx` |
| 8 Native shell | `data/tauri-fs.ts` |
| GitHub sync (#16) | `data/github-sync.ts`, `GitHubSetup.tsx` (welcome screen step), `SyncCard.tsx` (Settings card); see [docs/github-sync.md](../docs/github-sync.md) |
| Shared | `Loaded.tsx`, `components/Credit.tsx`, `components/sheetStyles.ts`, `pages/pageStyles.ts` |

The review page (`pages/ReviewPage.tsx`) opens from Results at `#/history/review/<id>` (`ReviewScreen` in `HistoryScreen.tsx`, until the review slice moves it).

## Data

`data/hooks.tsx` gives components `useSessionIndex()`, `useSession(date)` and `useReview(id)` inside a
`<DataProvider>`; components never see where the data comes from. `data/source.ts` builds that data straight from a
`TrainingStore`. Behind the store:

- **Browser** (`pnpm web`): an in-memory `DataFs` seeded from `data/sample.ts`, which bundles `sample-data/` (see
  [Quick start](../docs/development.md#quick-start)).
- **Tauri app**: `data/tauri-fs.ts`, a `DataFs` over a real folder through Tauri's fs plugin (a picked folder on
  desktop, app storage on Android).
