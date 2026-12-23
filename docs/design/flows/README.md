# Restyle spec: journeys, navigation, tokens and components

The design decisions for epic [#47](https://github.com/Mardzy/tallylift/issues/47) and its flow issues #48 to #56 and #118 (AI coach), and
the architecture calls from [#57](https://github.com/Mardzy/tallylift/issues/57) that the restyle depends on. **This file
and the files it links are the spec**: the restyle issues and the agents working them build from it. Each decision has a one-line reason.
Paul delegated these calls on 2026-12-18; any of them can be revisited by a PR to these files.

The clickable prototype that led here is the [preview page](https://claude.ai/artifact/G5rnNHDWES4jhCtt6fhBdU). It is
not part of this repo and it is not the spec: where the two differ, the spec wins. All data in it is fake.

## How the restyle lands

The restyle and the Fluent cleanup ([#41](https://github.com/Mardzy/tallylift/issues/41)) are **one piece of work**:
each feature is rebuilt once in `src/features/<name>/`, to the Code rules and in the look in [foundations.md](foundations.md), and the same PR deletes
the legacy files it replaces. Paul decided this on 2026-12-19 so no screen is cleaned up in today's look and then
repainted. The ordered issues, their dependencies and the PR estimate are in #41.

| Step | Issues | What changes | Depends on |
|---|---|---|---|
| Foundation | #82 theme, #83 and #84 `src/ui/`, #101 app foundation, #102 plan error codes | The theme for every screen at once; the component library; providers, TanStack Query and route modules with a `parent` for Back | nothing (#84 after #83) |
| Shared editor | #103 | Session, slot and rotation editors, built once for first run and Splits | #84, #102 |
| Navigation shell | #85 | Bar, rail and sidebar, the More screen, About, route moves; `Shell.tsx` is rebuilt, not restyled | #101, #82, #84 |
| One PR per feature | #86, #87, #88, #89, then #90, #104, #105, #106, #91 | The feature rebuilt in the new layout, with the behaviour decisions in its feature spec | the foundation; first run and Splits also #103; Settings and sync also #85 |
| Close-out | #107 | The last shared legacy files go, the rest is formatted | everything above |

- **Refactor and restyle share a PR.** Regressions stay visible without a pixel-for-pixel refactor first: text stays
  word for word except where this spec changes it, the e2e specs find things by text and role, so the PR lists every
  spec change with its reason and any other failure is a regression; every state hook gets a test.
- **No `restyle` flag.** The theme and the shell ship to everyone when they merge, and each feature switches when its
  PR merges, so for a while some screens are new and some old inside the new theme and shell. Reason: a flag would keep
  every legacy screen alive beside its replacement until the end, which is the double work this avoids. A feature that
  needs two PRs may hide its new screens behind a short-lived flag of its own ([Feature flags](../../conventions.md#feature-flags))
  until its last PR.
- **Visual baselines merge one PR at a time**, as the #41 plan says.
- **No repo-wide formatting pass.** A PR formats the files it touches; legacy files are deleted rather than formatted;
  the close-out formats what is left.

## Shared rules

Every feature follows these; they live in their own files to keep this index short.

| File | Holds |
|---|---|
| [navigation.md](navigation.md) | [Information architecture](navigation.md#information-architecture) (Train, Results, More; [Routes](navigation.md#routes)), [Navigation by size](navigation.md#navigation-by-size) (breakpoints 600 and 1024 px), [Back navigation](navigation.md#back-navigation), [Dead ends and duplicate paths](navigation.md#dead-ends-and-duplicate-paths) |
| [foundations.md](foundations.md) | [Token plan](foundations.md#token-plan) ([Colour](foundations.md#colour), [Icon tiles](foundations.md#icon-tiles), [Type](foundations.md#type), [Size and space](foundations.md#size-and-space), [Buttons](foundations.md#buttons)), [Components](foundations.md#components), [Shared states](foundations.md#shared-states); values and component tables are in Storybook (Docs > Tokens, Docs > Foundations) |

## Feature specs

Detailed behaviour of a feature lives in its own file next to this one; this README holds only the rules every feature
follows and a one-line summary in the Journey map and Route coverage. A feature spec never repeats a global rule: it
links here.

| Feature | Spec | Issue |
|---|---|---|
| Train: Bump rule (#29), rest timer | [train.md](train.md) | #49, #86 |
| More and GitHub sync as screens | [sync.md](sync.md) | #55, #85, #91 |
| Exercise filters | [exercises.md](exercises.md) | #52, #89 |
| AI coach | [coach.md](coach.md): entry points, layouts, transcript, confirm and Undo rules, empty and error states, setup, acceptance criteria | #118 |

## Deferred, not in this restyle

- **Full calendar view.** The week strip covers getting to a recent day; older days are in Results.
- **Measurements chart.**
- **Countdown rest timer** ([train.md](train.md#rest-timer)).

## Architecture calls (part of #57)

These are only the architecture calls the restyle needs. The full review that #57 asks for
(`docs/architecture/review.md`, with a diagram) is still open; much of it is already settled by the #41 plan and
[docs/conventions.md](../../conventions.md) (state, data flow, forms, strings, tests). The calls the restyle adds:

- **Routes stay in one table** per feature module (#41 B1); this spec's route moves land with the shell PR.
- **Breakpoints and layout live in the shell and `ListDetail`**, never in a feature: a feature renders its list and
  its detail, and the shell decides whether they sit side by side.
- **Silo boundaries hold.** The only new home is `src/features/more/` (the More screen, silo 7).
- **i18n**: every new screen and the +40% text check are covered by the Code rules; segments and action rows wrap.
- **The coach contract changes only for #29's rotation rule**, recorded in `lib/store/CONTRACT.md`.

## Journey map

Entry, steps, branches and exit for each journey, as drawn in the prototype.

| Journey | Issue | Entry | Steps | Branches | Exit |
|---|---|---|---|---|---|
| First run: sample data | #48 | Welcome | Start, Train, first set, profile card. Stories (`flows-first-run-sample-data--`): `see-the-welcome`, `get-started`, `try-the-sample-data` | Not now, Add details, Add bodyweight | Settings, Stop using sample data, back to Welcome |
| First run: build my split | #48, #51 | Start | Builder: how to train, sessions, edit, check. Stories (`flows-first-run-build-my-split--`): `see-the-welcome`, `get-started`, `open-the-builder`, `choose-full-body`, `remove-an-exercise`, `add-an-exercise`, `check-the-split`, `start-the-split` | Not sure or a popular split skips Sessions (3 steps); Save and exit leaves a draft | Train with the first-session hint, or Train with Continue / Discard draft |
| First run: start empty | #48 | Start | Start empty. Stories (`flows-first-run-start-empty--`): `see-the-welcome`, `get-started`, `start-empty` | none | Train's empty state with Build my split |
| First run: GitHub or a folder | #48, #55 | Start | Repo, branch, token; connecting. Stories (`flows-github-setup--`): `open-the-setup`, `a-token-is-refused`, `a-classic-token`, `connect-the-repository` | Classic token refused; desktop folder without coach plugin data | Train |
| Log today's workout | #49 | Train | Inline entry, Log set, Undo, rest timer, AMRAP set 3, extra set, Next | Tap a logged set to edit or delete; Mark exercise done | Workout done, then Results |
| Different session, one-off, past day | #49 | Train | Up next, session picker, `…` menu, Log a workout, week strip | Different session blocked once sets are logged | Results day, or back to Train |
| Results and a review | #50 | Results | Done day, edit a set, not-done day, weekly review. Stories: `flows-results--see-the-list`, `--open-a-done-day`, `--edit-a-set`, `--open-a-day-not-done`, `--open-the-weekly-review`. On a long history (`flows-results-long-history--`): `see-the-newest-three-months`, `show-earlier-months`, `show-the-oldest-month`, `show-earlier-reviews` | Log it now | Back to Results |
| Splits | #51 | More | Splits, session, slot, edit split, pause, saved split. Stories (`flows-splits--`): `see-the-splits`, `open-a-session`, `edit-an-exercise`, `add-an-exercise`, `edit-the-rotation`, `pause-the-split`, `resume-the-split` | New session, remove (confirm), popular, Build a new split (confirm) | Train paused with Resume, or the builder |
| Exercise library | #52 | More | Search, Filter sheet, detail, new or edit. Stories (`flows-exercises-library--`): `see-the-list`, `search`, `filter`, `open-an-exercise`, `archive-it`, `undo-the-archive`, `add-an-exercise` | No results; archive | Back to the list |
| Profile | #53 | More | Profile, bodyweight entry, measurements, edit. Stories (`flows-profile--`): `see-the-profile`, `fix-a-date-of-birth`, `edit-the-profile`, `add-bodyweight`, `edit-a-bodyweight-entry`, `add-measurements`, `delete-an-entry-and-undo`. Imperial height: `flows-settings--enter-a-height-in-feet-and-inches` | Imperial height in feet and inches; validation errors | Back to Profile |
| Settings | #54 | More | Theme, left-handed, units, data folder. Stories (`flows-settings--`): `see-the-settings`, `change-the-theme`, `turn-on-left-handed-mode`, `switch-to-imperial-units`, `enter-a-height-in-feet-and-inches`, `export-my-data`, `reset-the-sample-data`, `stop-using-the-sample-data` | Change data folder (confirm); Reset or Stop sample data | Welcome |
| Sync | #55 | More | Synced, waiting, unreachable, conflict, set-aside copy. Stories (`flows-github-sync--`): `see-it-synced`, `log-a-set-and-see-it-wait`, `sync-now`, `sync-while-offline`, `a-file-needs-a-choice`, `keep-mine`, `keep-theirs-and-see-the-set-aside-copy`, `put-a-copy-back`, `delete-a-copy`, `disconnect` | Keep mine or Keep GitHub's; Put back or Delete | Disconnect (confirm), Welcome |
| Shared states | #56 | Any screen | Offline, loading, error, empty Results, empty Train | Try again | The screen it came from |
| AI coach (ten journeys) | #118 | The AI coach button on any screen | See [coach.md](coach.md#journey-map) | | |

## Route coverage

Every route in `src/routes.tsx` and every screen outside the router, with its screen in the prototype.

| Route or screen | Prototype screen | Note |
|---|---|---|
| Welcome, Start (`FirstRun.tsx`) | `welcome`, `start` | "Use an existing data folder" only on desktop, as today |
| Folder picker | `folder` | Checking the folder holds coach plugin data before using it |
| GitHub setup (`features/sync/GitHubSetup.tsx`) | `github`, `connecting` | With branch and the classic-token error |
| `#/today` | `today` | Active, Up next, No active split with Resume, empty, draft card, first-session hint, profile card |
| `#/today` Overview | `overview` | In the `…` menu |
| `#/oneoff` | `oneoff` | Save as spare or Add to rotation |
| `#/history`, `#/history/:day`, `#/history/review/:id` | `history`, `day`, `review` | Review stays read-only (accepting proposals would change the coach contract) |
| `#/splits` and its sub-routes | `splits`, `splitedit`, `popular`, `sessionedit`, `session`, `slot` | |
| `#/build` | `wiz` | 3 or 4 steps |
| `#/exercises` and its sub-routes | `exercises`, `exnew`, `exdetail`, `exedit` | Filter sheet as decided in [exercises.md](exercises.md#exercise-filters) |
| `#/profile` and its sub-routes | `profile`, `profileedit`, `weight`, `measure` | |
| `#/profile/quick-add` (Quick add) | `quickadd` | |
| `#/more` | `more` | New |
| `#/more/about` | `about` | |
| `#/more/settings` (was `#/profile/settings`) | `settings` | |
| `#/more/sync` | `sync` | New |
| `#/more/coach` and the AI coach panel | see [coach.md](coach.md#route-coverage) | New (#118) |
| `#/more/flag-example` | none | Developer placeholder behind its flag; not restyled |
| Confirm dialogs, toasts | dialogs, toast | Remove session, delete, discard draft, start new split, change folder, disconnect, stop sample data |

## History

- **Draft and round 1 review (2026-12-18).** An adversarial review of the first prototype against #47 to #56 and
  `src/` found 20 issues (dead buttons, Log set drifting from today's inline entry, missing screens, sync not matching
  `docs/github-sync.md`, accessibility and i18n gaps); all were fixed in the prototype before these decisions.
- **Decisions (2026-12-18).** Paul delegated the open calls; this file records them. The draft that listed them as
  proposals was PR #74, closed unmerged.
- **Review of the decisions (2026-12-18).** An independent review found the first #29 rule remembered every session
  forever, the icon-tile glyphs failed in dark mode, and a few issues overlapped; all fixed above. Mockups at every size
  stay in the prototype, not in the repo, by Paul's choice.
- **Refactor and restyle combined (2026-12-19).** Paul merged the #41 cleanup and the restyle into one PR per feature
  and dropped the `restyle` flag, so no feature is worked twice; see How the restyle lands.
- **AI coach journey map (2026-12-20).** #118 added the AI coach to the prototype (ten journeys) and its spec,
  [coach.md](coach.md), from Paul's decisions in #117 and #118; it also names the coach plugin's screens apart from it.
- **Split into files (2026-12-20).** At Paul's ask on PR 139 this README became the index and keeps only what every
  feature shares at a glance; the shared rules moved word for word to [navigation.md](navigation.md) and
  [foundations.md](foundations.md), and each feature's behaviour decisions to its own spec ([train.md](train.md),
  [sync.md](sync.md), [exercises.md](exercises.md), [coach.md](coach.md)).
