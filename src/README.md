# src/: screens and app shell

The React UI (Fluent UI components, themed in `theme.ts`). It gets all its data through [`data/`](#data) and never
touches files itself. Pure logic lives in [`lib/`](../lib/README.md).

Code goes in `app/` (the shell, crash screen and chat wiring), `ui/` (components), `shared/` (cross-feature state and
strings) and `features/<name>/` (one folder per screen group), and follows the [Code rules](../AGENTS.md#code-rules) and
[conventions](../docs/conventions.md). What is left directly in `src/` is the entry point (`main.tsx`, `vite-env.d.ts`),
the route table (`routes.tsx`), and small app-wide modules (`settings.ts`, `theme.ts`, `useDarkMode.ts`, `toast.tsx`);
the cleanup that moved every screen into `features/` ([#41](https://github.com/Mardzy/tallylift/issues/41)) is done.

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
`back` from the route context; every screen today has one. A route without `titled` would get a Back bar from the shell instead.

- **Train** shows the active workout: one in progress, else today's planned session, else the next session of the
  split's rotation. The calendar (`#/today/calendar`) shows the month and plans days ahead. From here you can also do a different session or log a
  workout for today only (Log a workout), which never changes the rotation or the saved sessions, or add an activity
  (`#/activity`, or `#/activity/<date>` from the calendar: a run, a spin class or a game, saved in the day's `## Cardio`;
  it never moves the rotation).
- **Results** lists every logged day, newest first; a day opens in the workout view. Once a set is logged it also leads to
  **Personal records** (`#/history/records`) and **Weekly sets per muscle** (`#/history/volume`).
- **More** (`features/more/`) is a list in three groups: **Profile** (`#/profile`: details, bodyweight, body
  measurements) and **Quick add** (`#/profile/quick-add`: log a set on any day); **Splits** (`#/splits`: sessions, their
  exercises and the rotation) and **Exercises** (`#/exercises`: search and edit the library); **Settings**
  (`#/more/settings`: theme, units, left-handed mode, data folder), **GitHub sync** (the connect step until connected) and **About**
  (`#/more/about`, `features/about/`).
- `#/build` is the split builder and `#/splits/~popular` the guide to popular workout splits. The old `#/sessions` link redirects to Train.
- `#/more/settings/developer` turns [feature flags](../docs/conventions.md#feature-flags) on or off on this device. No menu links to it. A route with `flag:` in `routes.tsx` exists only while its flag is on.

### First run

A welcome screen, then a choice:

- **Build my split**: a short builder that writes `program.md` and today's planned session. Either you know how you want
  to train and make your own sessions, or you don't yet and start on one full body workout of 8 exercises. It never asks about experience and never recommends a split; `features/first-run/popular/` explains the common ones and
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
| 0 Test harness | `main.tsx` (bundled fonts), `vite-env.d.ts` |
| 1 Data and storage | `data/hooks.tsx`, `data/source.ts`, `data/sample.ts` |
| 3 Train | `features/train/` (Train, Log a workout, Quick add) |
| 4 Results and review | `features/results/` (the list, the days and the review) |
| 5 Library, splits, first run | `features/splits/` (Splits, sessions, slots), `features/first-run/` (welcome, start, the split builder and the popular splits guide), `shared/onboarding/` (the draft) |
| 6 Profile, settings, units | `features/profile/` (Profile and Settings), `settings.ts`, `useDarkMode.ts`, `theme.ts` |
| 7 App shell | `app/shell/` (bar, rail, sidebar, Back), `app/crash/` (the crash screen: catches errors thrown while a screen renders, not ones in event handlers or async code, nor in the bars or chat button outside the boundary), `features/more/`, `features/about/`, `routes.tsx`, `toast.tsx` |
| 8 Native shell | `data/tauri-fs.ts` |
| AI coach (#117) | `features/chat/` (the sheet or panel, cards, transcript), `features/chat-settings/` (`#/more/coach`, its About and key screens), `app/AppChat.tsx` and `app/useChatEnv.ts` (wiring to the open folder); see [docs/agent.md](../docs/agent.md) |
| GitHub sync (#16) | `data/github-sync.ts`, `features/sync/` (the sync screen at `#/more/sync`, and the welcome screen step); see [docs/github-sync.md](../docs/github-sync.md) |

The review page (`features/results/ReviewScreen.tsx`) opens from Results at `#/history/review/<id>`: under 1024 px it takes the screen, from 1024 px it sits in the detail pane.

## Data

`data/hooks.tsx` gives components `useSessionIndex()`, `useSession(date)` and `useReview(id)` inside a
`<DataProvider>`; components never see where the data comes from. `data/source.ts` builds that data straight from a
`TrainingStore`. Behind the store:

- **Browser** (`pnpm web`): an in-memory `DataFs` seeded from `data/sample.ts`, which bundles `sample-data/` (see
  [Quick start](../docs/development.md#quick-start)).
- **Tauri app**: `data/tauri-fs.ts`, a `DataFs` over a real folder through Tauri's fs plugin (a picked folder on
  desktop, app storage on Android).

### Decision: how the file store's status reaches screens (#400, part of #46)

Keep TanStack Query for the data folder's content, and keep the GitHub sync status in its own memory-only store.
Do not add a store for loading status.

- **Loading and errors** of the folder's content are the query state (`isLoading`, `error`) that `useSessionIndex`,
  `useSession` and `useReview` already return. A second copy in a zustand store would have to be kept in step with the
  cache by hand, and Code rule 8 says data-folder content goes through TanStack Query.
- **Freshness** is by invalidation, not by a counter: a write to a file invalidates the queries that read it
  (`invalidateForPath`), and a completed sync or the window regaining focus invalidates all (`invalidateAll`).
- **Sync status** (`shared/sync/useSyncStore.ts`) is app state about a running job, not folder content. It stays a small
  zustand store in memory only.
- **`DataProvider`** only hands the hooks their source. The old `revision` and `bump` (screens re-reading after a
  write) are gone: every screen reads through queries and a write invalidates what reads it.

Rejected: moving everything into zustand (duplicates the query cache, loses its dedupe and refetch), and a new
`revision`-style counter (the invalidation above does that precisely).
