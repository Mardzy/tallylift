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

This is the same layout as the coach plugin's data folder.

**Naming rules.** The coach plugin finds files by these exact names, so they are not renamed or given suffixes:

- **The folder says what a file is**: `log/`, `reviews/`, `splits/`.
- **The file name is its key**: a date (`YYYY-MM-DD`), a week, or a split's name.
- **`.app.` marks a file only the app reads** (`exercises.app.json`); the coach ignores it. A new app-only file
  follows the same rule. The app reads and writes it only through the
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

A warm-up set logged in the app (Settings, Track warm-up sets; off by default) goes under its own `## Warmup` heading, between `## Plan` and `## Actual`, in the same
line format. It is shown greyed with a W and counts toward nothing; the coach plugin ignores the section
([CONTRACT.md](../lib/store/CONTRACT.md#warm-up-sets)).

A superset is a `superset A` tag at the start of the note of each of its `## Plan` lines, and of the Notes cell of its
rows in `program.md`; the same letter on neighbouring exercises means one superset
([CONTRACT.md](../lib/store/CONTRACT.md#supersets)).

Notes written in the app go in that same note: the exercise's first, then each noted set as `set <n>: <note>`, joined with
`;` (`— felt strong; set 2: L8 R10`).

Logging the first set onto a `planned` or `skipped` day marks it `done`, which is what `/coach:log` writes, because the
coach only counts sets on a `done` day. Deleting every set turns it back to `planned`. The rotation ("Next up") counts
the same days the coach does: `status: done` with at least one set. See [CONTRACT.md](../lib/store/CONTRACT.md).

A planned day dated after today is an *upcoming plan* ([#31](https://github.com/Mardzy/tallylift/issues/31)):
Train and Next up ignore it until its date comes, so planning ahead changes nothing for someone who never does it. It
is the same day file the coach reads (`status: planned`, a `## Plan`), with a later date.

Train never writes a day just because it was opened: with nothing on today, it shows the split's next session and
writes the planned day only when you tap **Start**. "Do a different session" changes only `session:` and `## Plan`,
and keeps the day's cardio, notes and other front matter.
Doing the session of the nearest plan ahead on a day with nothing planned moves that day file to today instead
([CONTRACT.md](../lib/store/CONTRACT.md), "Training early").

**Activities** (run, ride, spin, hockey) are lines under `## Cardio` in the same day log, in the coach's own format:
`- Spin 45min — 520 kcal, hard class` (name, minutes, then an optional note; the app writes calories first in the
note). A day with only activities has `session: Cardio`, `status: done` and no `## Actual`. Deleting the last
activity of such a day removes its file; the app deletes only the activity it showed, and refuses when that line changed
meanwhile.

**`program.md`**: `# Program: <split name>`, a description, `## Meta` (methodology, rotation), progression and deload
rules, and `## Sessions` with one `### <session>` table per session (Exercise, Sets x Reps, Target RPE, Notes). See
[`sample-data/athletes/sam/program.md`](../sample-data/athletes/sam/program.md). A description line that starts like
structure (`#`, `|`, `- rotation:`, `- status:`) is written with a backslash in front (`\# note`) and read back without it.

**`profile.md`**: the app's own fields (birth date, height, goals, dated bodyweight and body measurements) live in one
block between `<!-- tallylift:profile -->` and `<!-- /tallylift:profile -->`. Everything outside the block (the coach's
interview notes, injuries, gym) is never touched. Values are stored metric; only the screen converts units.

**`exercises.md`**: the coach's table (Exercise, Aliases, Equipment, Muscles, Main). Aliases map other names to one
exercise. App-only fields (kit, side, cues, links, archived) go in `exercises.app.json` next to it.

**Display names** for exercises come from the bundled [`exercises.json`](../exercises.json), keyed by the name used in
the logs. Under it sits the generated [`exercises.catalog.json`](../exercises.catalog.json): all 897 exercises of
[free-exercise-db](https://github.com/yuhonas/free-exercise-db) (name, primary muscles, equipment, level, mechanic,
category; no images or instructions), which is public domain (Unlicense). Its names are the standard; hand-written
entries are variations on top. Regenerate with `node scripts/gen-exercise-catalog.ts <free-exercise-db dist/exercises.json>`.
Precedence by id: catalog, then `exercises.json`, then `exercises.app.json` (your own exercises and edits win).

## Older formats

A new version must open every older format and keep what it does not understand: the rule is in
[lib/store/CONTRACT.md](../lib/store/CONTRACT.md#forward-compatibility), and each released format has a made-up
folder under [`test/fixtures/formats/`](../test/fixtures/formats/).

## Sample data

[`sample-data/`](../sample-data/) holds small **fake** data (athlete "sam") that the browser demo and the tests run on.
Never put real logs or a real `profile.md` in this repo.
