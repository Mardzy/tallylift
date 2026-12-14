# Data format

TallyLift reads the coach plugin's data folder **at runtime** and writes back to it in the same formats, so one folder
works in both: log a set in the app and `/coach:plan` sees it; plan a session with the coach and the app shows it.

## Folder layout

```
<data folder>/
  .coach.json                         schema, units, language, default athlete and athletes
  exercises.md                        optional: exercise aliases (coach table)
  exercises.app.json                  optional: app-only exercise fields
  athletes/<id>/
    program.md                        the split: sessions, rotation, rules
    profile.md                        optional: the coach's notes plus the app's profile block
    log/YYYY-MM-DD.md                 one log per day
    reviews/<id>.md                   optional: /coach:review results
```

This is the same layout as the coach plugin's data folder. The app reads and writes it only through the
[store](../lib/README.md#store).

## Files

**`.coach.json`**: for example
`{ "schema": 1, "units": "kg", "language": "en", "default_athlete": "sam", "athletes": { "sam": { "name": "Sam" } } }`.

**Day logs** (`athletes/<id>/log/YYYY-MM-DD.md`): front matter, then the plan and what was done.

```md
---
date: 2026-12-08
session: Pull A
status: done
---

## Plan
- Underhand Lat Pulldown: 60 x 10, 50 x 10, 50 x AMRAP

## Actual
- Underhand Lat Pulldown: 60x10, 50x10, 50x7 — text after a dash is a note
```

A set is `load x reps`: `85 x 9+`, `70×AMRAP`, `80x10x3` (three sets), `BW+10x8`, `BW x 12`. The `x` can also be `×`,
Cyrillic `х` or `*`. A note starts at ` — `, ` – `, ` -- ` or ` - ` and never holds sets. Logging a set in the app
extends that exercise's line under `## Actual` (before any note), or adds a line; if the day has no file yet, it is
created with `status: done`.

Logging onto a day whose `status` is `planned` leaves it `planned`, so "Previous" on later sessions ignores it until it
is marked `done` (the same rule as coach-ui).

**`program.md`**: `# Program: <split name>`, a description, `## Meta` (methodology, rotation), progression and deload
rules, and `## Sessions` with one `### <session>` table per session (Exercise, Sets x Reps, Target RPE, Notes). See
[`sample-data/athletes/sam/program.md`](../sample-data/athletes/sam/program.md).

**`profile.md`**: the app's own fields (birth date, height, goals, dated bodyweight and body measurements) live in one
block between `<!-- tallylift:profile -->` and `<!-- /tallylift:profile -->`. Everything outside the block (the coach's
interview notes, injuries, gym) is never touched. Values are stored metric; only the screen converts units.

**`exercises.md`**: the coach's table (Exercise, Aliases, Equipment, Muscles, Main). Aliases map other names to one
exercise. App-only fields (kit, side, cues, links, archived) go in `exercises.app.json` next to it.

**Display names** for exercises come from the bundled [`exercises.json`](../exercises.json), keyed by the name used in
the logs.

## Sample data

[`sample-data/`](../sample-data/) holds small **fake** data (athlete "sam") that the browser demo and the tests run on.
Never put real logs or a real `profile.md` in this repo.
