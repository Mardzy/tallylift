# User flows: clickable mockups

Draft of the journey map for [#47](https://github.com/Mardzy/tallylift/issues/47), to work through with Paul in the joint session. Design docs only: nothing under `src/` changes.

**The clickable prototype is the [preview page](https://claude.ai/artifact/G5rnNHDWES4jhCtt6fhBdU)**, not part of this repo. This README is the spec it led to: what the restyle issues and agents build from. Where the two differ, this README wins.

- **Journeys** (left): one or more per flow issue. Pick one and step through with Next; a yellow outline marks the tap that leads to the next step, and the note shows the step's route. You can also click around freely.
- **Size**: phone 360 portrait and landscape, tablet portrait and landscape, laptop 1280, desktop 1440, wide 1920.
- **Theme**, **State** (normal, loading, empty, error, offline), **Left-handed** and **+40% text** (every label made 40% longer, for the i18n check) apply to every screen. Units switch in Settings.
- A dashed **Proposal** pill marks what the app doesn't do today. Everything else follows `src/` as of this draft.

All data is fake, like `sample-data/`.

## Journey map

Entry, steps, branches and exit for each journey. Every step is clickable in the mockup.

| Journey | Issue | Entry | Steps | Branches | Exit |
|---|---|---|---|---|---|
| First run: sample data | #48 | Welcome | Start, Train, first set, profile card | Not now, Add details, Add bodyweight | Settings, Stop using sample data, back to Welcome |
| First run: build my split | #48, #51 | Start | Builder in the shell: how to train, sessions, edit, check | Not sure or a popular split skips Sessions (3 steps); Save and exit leaves a draft | Train with the first-session hint, or Train with Continue / Discard draft |
| First run: GitHub or a folder | #48, #55 | Start | Repo, branch, token; connecting | Classic token refused; desktop folder without coach data | Train |
| Log today's workout | #49 | Train | Inline entry, Log set, Undo, rest, AMRAP set 3, extra set, Next | Tap a logged set to edit or delete; Mark exercise done | Workout done, then Results |
| Different session, one-off, past day | #49 | Train | Up next, session picker, `…` menu, Log a workout, week strip | Different session blocked once sets are logged | Results day, or back to Train |
| Results and a review | #50 | Results | Done day, edit a set, missed day, weekly review | Log it now; Bump (proposal) | Back to Results |
| Splits | #51 | More | Splits, session, slot, edit split, pause, saved split | New session, remove (confirm), popular, Build a new split (confirm) | Train paused with Resume, or the builder |
| Exercise library | #52 | More | Search and filters, detail, new or edit | No results; archive | Back to the list |
| Profile | #53 | More | Profile, bodyweight entry, measurements, edit | Imperial height in feet and inches; validation errors | Back to Profile |
| Settings | #54 | More | Theme, left-handed, units, data folder | Change data folder (confirm) | Welcome |
| Sync | #55 | More | Synced, waiting, unreachable, conflict, set-aside copy | Keep mine or Keep GitHub's; Put back or Delete | Disconnect (confirm), Welcome |
| Shared states | #56 | Any tab | Offline, loading, error, empty Results, empty Train | Try again | The screen it came from |

## Route coverage

Every route in `src/routes.tsx` and every screen outside the router, with where it is in the mockup.

| Route or screen | Prototype screen | Status |
|---|---|---|
| Welcome, Start (`FirstRun.tsx`) | `welcome`, `start` | Drawn. "Use an existing data folder" only at desktop sizes, as in `FirstRun.tsx` |
| Folder picker | `folder` | Drawn. Checking the folder first is a proposal |
| GitHub setup (`GitHubSetup.tsx`) | `github`, `connecting` | Drawn, with branch and the classic-token error |
| `#/today` | `today` | Drawn: active, Up next, No active split with Resume, empty, draft card, first-session hint, profile card |
| `#/today` Overview | `overview` | Drawn, moved into the `…` menu |
| `#/oneoff` | `oneoff` | Drawn, with Save as spare or Add to rotation |
| `#/history`, `#/history/:day`, `#/history/review/:id` | `history`, `day`, `review` | Drawn. Review is read-only, as today |
| `#/splits`, `~edit`, `~popular`, `new`, `:session`, `:session/edit`, `:session/slot/:slot` | `splits`, `splitedit`, `popular`, `sessionedit`, `session`, `slot` | Drawn |
| `#/build` | `wiz` | Drawn with the real steps (3 or 4) |
| `#/exercises`, `new`, `:id`, `:id/edit` | `exercises`, `exnew`, `exdetail`, `exedit` | Drawn. Filter menus are placeholders |
| `#/profile`, `edit`, `weight/:date`, `measurements/:date` | `profile`, `profileedit`, `weight`, `measure` | Drawn |
| `#/profile/settings` | `settings` | Drawn |
| `#/profile/quick-add` (`LogSet.tsx`) | `quickadd` | Drawn |
| `#/more/*` (About) | `about` | Drawn |
| More screen | `more` | **Proposal**: today More is a popup menu (`Shell.tsx`) |
| Sync screen | `sync` | **Proposal**: today a card in Settings (`SyncCard.tsx`); same states and actions |
| Confirm dialogs, toasts | dialogs, toast | Drawn: remove session, delete, discard draft, start new split, change folder, disconnect, stop sample data |
| Calendar view, measurements chart | none | Deferred until the flows are signed off |

## Information architecture (proposal)

Today the bottom bar has **Train** and **Results** plus a menu button that opens a popup (`Shell.tsx`). The proposal keeps the two tabs and turns the menu into a **More** screen:

- **Train**: the active workout. Less common actions move into a `…` menu on the title bar: do a different session (only before any set is logged, as today), log a workout, overview, and bump to the next slot (#29, proposal). The calendar icon opens a week strip; past days open in Results.
- **Results**: logged days and reviews in one list, grouped by month. A filter (All, Workouts, Reviews) is a proposal.
- **More**: a GitHub-style grouped list. *You*: Profile, Quick add. *Training*: Splits, Exercises. *App*: Settings, GitHub sync (when connected), About. It needs its own `#/more` route, since `#/more` renders About today.

Navigation by size: bottom bar under 600 px, a rail from 600 px (tablet, phone landscape), a labelled sidebar from 1024 px with every More item listed. From 1024 px, Results and More show list and detail side by side; picking another item replaces the detail, and Back only shows when there is somewhere to go back to. Sheets become centred dialogs from 600 px. Left-handed mode mirrors the bar, rail, panes, steppers and button rows.

## Dead ends, duplicate paths, unclear back (decisions to confirm)

| Today (evidence) | Proposal |
|---|---|
| The day picker shows past days inside Train, with "Back to today's workout" (`Workout.tsx:319`) | Past days open in Results (`#/history/:day`), so Back goes to Results |
| Settings lives at `#/profile/settings` but opens from the menu (`Shell.tsx:31`) | Route it as `#/more/settings`; the old link redirects |
| Stopping the sample data means going through "Change data folder" (`SettingsScreen.tsx`) | Settings gets Reset sample data and Stop using sample data while on sample data |
| A planned day that wasn't done shows as "planned · 0/2" in Results, with nothing to do about it | Offer Log it now and, with #29, Bump to next slot |
| Sync status only shows inside Settings (`SyncCard.tsx`) | A GitHub sync row in More and Settings, with a count when a file needs a choice |

## Token plan (proposal)

Colour tokens for dark and light, each mapped to the Fluent UI v9 token it becomes in `src/theme.ts`:

| Token | Light | Dark | Fluent v9 token, note |
|---|---|---|---|
| `--bg` | `#f6f8fa` | `#010409` | colorNeutralBackground2 |
| `--surface` | `#ffffff` | `#0d1117` | colorNeutralBackground1 |
| `--surface-2` | `#f0f3f6` | `#161b22` | colorNeutralBackground1Hover |
| `--ink` | `#1f2328` | `#f0f6fc` | colorNeutralForeground1 |
| `--ink-2` | `#59636e` | `#9198a1` | colorNeutralForeground2 |
| `--ink-3` | `#6e7781` | `#7d8590` | colorNeutralForeground3 |
| `--line` | `#c8d1da` | `#3d444d` | colorNeutralStroke1 |
| `--line-soft` | `#e1e6eb` | `#262c36` | colorNeutralStroke2 |
| `--accent` | `#c21f26` | `#c9302c` | colorBrandBackground: the one accent, 5.9:1 with white |
| `--accent-ink` | `#ffffff` | `#ffffff` | colorNeutralForegroundOnBrand |
| `--accent-text` | `#b41c22` | `#ff8182` | colorBrandForeground1 |
| `--ok` | `#1a7f37` | `#3fb950` | colorStatusSuccessForeground1 |
| `--warn` | `#9a6700` | `#d29922` | colorStatusWarningForeground1 |
| `--warn-bg` | `#fff8c5` | `#2b2111` | colorStatusWarningBackground1 |
| `--err` | `#a40e26` | `#ffa198` | colorStatusDangerForeground1: darker than the accent, always with an icon |
| `--err-bg` | `#ffebe9` | `#2d1214` | colorStatusDangerBackground1 |
| `--sel` | `#1f2328` | `#f0f6fc` | selected segment: neutral, not the accent |
| `--sel-ink` | `#ffffff` | `#0d1117` |  |
| `--focus` | `#0969da` | `#4493f8` | colorStrokeFocus2 |

In short:

- **Neutrals**: background, surface, three text levels, two strokes.
- **One accent**: TallyLift red, darkened to `#c21f26` light and `#c9302c` dark so white text passes AA.
- **Status**: success, warning, danger. Danger is darker than the accent and always comes with an icon and an outline, so it doesn't read as the accent.
- **Selected segments** use a neutral fill, not the accent.
- **Focus ring**: its own token, used on every control.
- **Icon tiles**: red, blue, green, orange, purple, yellow, slate, pink and teal, the same in both themes. Session colours become tile colours instead of whole-screen header bands.
- **Sizes**: radius 6, 12 and 16; spacing 4 to 24; a 48 px minimum target.
- **Buttons**: one height, 48 px, for every button; the primary action differs by colour, not size. 12 px between buttons, side by side or stacked, and 20 px between content and its action row. Under 420 px the primary is full width and the secondary drops to a text button beneath it.

## Components the mockups use

- **Bars and lists**: large title bar with icon actions, section header, grouped list with icon-tile rows (a chevron only when the row does something).
- **Controls**: segmented control that wraps, switch, stepper with a typed value.
- **Containers**: card, message bar (info, warning, error), bottom sheet with a sticky action row (a dialog from 600 px), confirm dialog.
- **Feedback**: toast with a real Undo, rest timer (proposal), empty state with action, skeleton rows.
- **Navigation**: bottom bar, rail and sidebar.

## Adversarial review, round 1

An adversarial reviewer went through the first draft against #47 to #56 and `src/`. It returned 20 findings.

**Fixed in this round:**

1. Every list-row action was dead (a click-handler bug). Every journey step and every button on it is now click-tested in a script at four sizes.
2. **Log set** went back to today's one-tap inline entry, with typed values, prefilled from the target. Also:
   - the actual set shows in green, and tapping it edits or deletes it;
   - extra sets;
   - "Next: exercise" after the last set;
   - a real Undo;
   - AMRAP set 3 prefilled from last time;
   - the toast moved to the top, away from the button.
3. **Phone landscape**: a compact title, and the entry sits beside the set table.
4. **Missing screens**, now drawn:
   - Splits: split edit, session edit and new, slot edit, saved splits (Use, Duplicate, Delete);
   - Profile: measurements;
   - Train: draft resume, Up next with Start, No active split with Resume;
   - Exercises: filters, no results, archive;
   - Sync: waiting, syncing and error states.
5. **Sync** now matches `docs/github-sync.md`:
   - a conflict holds the file until you choose Keep mine or Keep GitHub's;
   - set-aside copies offer Put back or Delete;
   - setup asks for a branch;
   - disconnecting goes back to the welcome screen.
6. **Review**: read-only again, showing each proposal's kind and decision. Accepting in the app would change the coach contract.
7. The README's claims about today's app are corrected, with file references.
8. **Train rules** follow `Onboarding.tsx` and `TodayPlan.tsx`:
   - the first-session hint only shows after the builder;
   - the profile card only shows after the first set, and now sits below the exercises;
   - "Different session" is blocked once sets are logged.
9. **Accessibility**: a focus ring, 48 px targets, AA contrast for the accent, danger distinct from the accent, and a neutral selected segment.
10. **i18n**: a +40% text toggle. Segments and button rows wrap.
11. **List and detail**: no more phantom Back entry, one selection in the sidebar, and every More item in the sidebar.
12. **Fake data**: each day has its own session data, and the invented workout duration is removed.

**Kept, with the reason:**

- **The rest timer** stays, marked Proposal: #49 asks for rest on the log-set screen, and the set 3 rest is the moment it matters.
- **Bump to next slot** stays, marked Proposal and linked to #29: #29 is open and asks for exactly that.
- **The More screen and the sync screen** stay as proposals: GitHub's mobile layout is the reference in #47, and sync needs a visible home.

**Deferred to the joint session:**

- A second Train column (next exercise or rest) at 1280 px and wider.
- Whether filter menus in Exercises are chips or a sheet.
- The full calendar.

**Corrected outside this folder:**

- #47 calls `LogSet.tsx` "the log-set sheet". It is Quick add. Worth fixing in the issue.
