# User flows: clickable mockups

First draft of the journey map for [#47](https://github.com/Mardzy/tallylift/issues/47), to work through with Paul in the joint session. Design docs only: nothing under `src/` changes.

**Open [`index.html`](index.html) in a browser.** It is one self-contained file with no build and no network.

- **Journeys** (left): one per flow issue. Pick one and step through with Next; a yellow outline marks the next tap. You can also click around freely.
- **Size**: phone 360 portrait and landscape, tablet portrait and landscape, laptop 1280, desktop 1440, wide 1920.
- **Theme**, **State** (normal, loading, empty, error, offline) and **Left-handed** apply to every screen. Units switch in Settings.

All data is fake, like `sample-data/`.

## Journeys covered

| Journey | Issue | Steps |
|---|---|---|
| First run: try sample data | #48 | Welcome, Start, Train with first-session hint and optional profile card, leave the demo |
| First run: build my split | #48, #51 | Start, builder (how to train, sessions, rotation, check and save), Train |
| First run: GitHub or a folder | #48, #55 | Repo and token with error state, connecting; desktop folder pick with error state |
| Log today's workout | #49 | Train, log-set sheet, saved toast with Undo, pick another exercise, workout done |
| Different session, one-off, past day | #49 | Train menu (different session, log a workout, overview, skip), week strip, past day |
| Results and a review | #50 | Results by month, done day, missed day, weekly review with proposals |
| Splits: switch, pause, edit | #51 | Current split, sessions, session slots, remove dialog, popular splits |
| Exercise library | #52 | Search and list, detail, new and edit form |
| Profile, weight, measurements | #53 | Profile, bodyweight sheet, edit profile with validation (#58) |
| Settings | #54 | Theme, left-handed, units, data folder, reset or leave the demo |
| Sync, conflicts, offline, shared states | #55, #56 | Sync status, conflict with set-aside copy, offline banner, loading, error, empty |

## Information architecture (proposal)

Three tabs, as today: **Train**, **Results**, **More**.

- **Train**: the active workout. Less common actions move into a `…` menu on the title bar: do a different session, log a workout (one-off), overview, skip today. The calendar icon opens a week strip; past days open in Results.
- **Results**: logged days and reviews in one list, grouped by month, with a filter (All, Workouts, Reviews).
- **More**: a GitHub-style grouped list. *You*: Profile, Quick add. *Training*: Splits, Exercises. *App*: Settings, GitHub sync, About. A *Demo* group appears only on sample data.

Navigation by size: bottom bar under 600 px, a narrow rail from 600 px (tablet, phone landscape), a labelled sidebar from 1024 px. From 1024 px, Results and More are list and detail side by side, and sheets become centred dialogs from 600 px. Left-handed mode mirrors the bar, rail, panes, steppers and button rows.

## Dead ends, duplicate paths, unclear back (decisions to confirm)

From a read of the current code; walk each one in the running app before deciding.

| Today | Proposal |
|---|---|
| Quick add is in the menu and the log-set sheet does the same job | Keep Quick add for "a set on another day" only; today's sets go through Train |
| Settings is under Profile (`#/profile/settings`), so back from Settings lands on Profile | Settings sits directly under More; route becomes `#/more/settings` (old link redirects) |
| The day picker on Train shows past days inside Train, with "Back to today's workout" | Past days open in Results (`#/history/:day`), so back goes to Results |
| Leaving the demo is only possible through "Change data folder" | Settings and More get Reset demo data and Leave the demo while on sample data |
| A missed planned day is a dead end in History | Missed day offers Log it now or Bump to next slot (#29) |
| The builder has no way back to the welcome screen on first run | Back on step 1 returns to Start; the draft is kept |

## Token plan (proposal)

The CSS variables at the top of `index.html` are the plan, each commented with the Fluent UI v9 token it maps to in `src/theme.ts`: neutrals for background, surface, three text levels and two strokes; **one accent** (TallyLift red); success, warning and danger; an icon-tile palette (red, blue, green, orange, purple, yellow, slate, pink, teal) shared by both themes; radius 6, 12 and 16; spacing 4 to 24. Session colours become icon-tile colours instead of whole-screen header bands.

## Components the mockups use

Large title bar with icon actions; section header; grouped list with icon-tile rows; segmented control; switch; stepper; card; message bar (info, warning, error); bottom sheet (dialog from 600 px); confirm dialog; toast with Undo; empty state with action; skeleton rows; bottom bar, rail and sidebar.

## Not in this draft

Exact type scale, i18n stress test at +40 % label length, the full calendar, and the measurements and slot edit forms. Those follow once the flows are signed off.
