# The data contract

TallyLift and the coach plugin read and write the same data folder. Paul's real logs go through this layer, so
these rules are tested (`pnpm test test/store`) and any change to them goes through this file first.

| Test file | What it locks |
|---|---|
| `test/store-roundtrip.test.ts` | With nothing changed, every file in `sample-data/` and in the coach fixtures comes back byte for byte: logs, `program.md`, `profile.md`, `exercises.md`, directly and through the store. |
| `test/store-contract.test.ts` | Reading what the coach writes, and writing what the coach would write for the same set, checked against a copy of the coach's own log grammar. Fixtures in `test/fixtures/coach/` are anonymised copies of the shapes in the `training` repo (athlete "alex", made-up numbers). |
| `test/format-compat.test.ts` | Every folder under `test/fixtures/formats/` (one per released format, made-up data) opens in this version, and unknown fields and sections survive a write. |
| `test/store-concurrency.test.ts` | A day's file that changed since the app read it never loses that change. |
| `test/store-logset.test.ts` | Status changes, RPE spellings, CRLF files, comma decimals, miss markers (with a dash inside too), sets under an alias. |

## Files

| File | Written by the app | How |
|---|---|---|
| `athletes/<id>/log/<date>.md` | Logging, editing and deleting a set; starting or swapping a day's session; planning, moving and removing a dated plan | Logging: only the touched `## Actual` line and the `status:` line change, in the file's own line ending (LF or CRLF). Everything else stays byte for byte. A day left with nothing in it (no plan, sets, cardio or notes) is removed. Starting a session (a tap on Train's **Start**, never just opening the screen) creates the day only if it has no file. Swapping a session (`replaceDay`) is refused once a set is logged; otherwise only `session:` and `## Plan` change, and `## Cardio`, `## Notes` and other front matter are kept. Dated plans (`planSession`, `movePlan`, `changePlan`, `removePlan`): `planSession` writes a new day with `status: planned` and a `## Plan`, and refuses a date that already has a day, except a day with only activities (notes allowed), which takes the plan and keeps them (`status: planned`, as `replaceDay` does; its `session:` becomes the plan's and returns as `Cardio` when the plan is removed, whatever it said before). `movePlan` changes only `date:` and moves the file; it is refused when the source has no plan, has sets, cardio or notes (they belong to the date they were written on; to change such a day's plan, `remove_plan` then `plan_session` on the new date), or the target date has a day. The commands also refuse a target before today and, for `plan_session`, a paused or ended split and a session with no exercises (no empty `## Plan`); refusals carry `detail.reason` (`has_sets`, `has_other`, `taken`, `past`, `program_not_active`). `removePlan` deletes the file when only the plan is in it; with cardio or notes it drops just `## Plan` (a day with cardio becomes `done` and `session: Cardio`, one with only notes `skipped`, a status the coach accepts with no sets; the plugin's own source is not in this repo, so that is read from its documented format only). `changePlan` (command `change_plan_session`) puts another session's plan on a planned day under one lock: only `session:` and `## Plan` change (`swapPlan`, the text edit `replaceDay` uses for a day that has a plan), so `date:`, `status:`, cardio, notes and other front matter stay byte for byte. It is refused with `has_sets` or `no_plan` and writes nothing; with `expected` (the session the person saw) it is refused as `stale` when the day's `session:` is another one now; the session the day already has writes nothing (a coach-written plan is not regenerated). It returns `previous`, the day's text as it was; the app's Undo calls `changePlan` with that text and the session it wrote as `expected`, so the plan comes back byte for byte, and is refused (`stale`) if the day changed again meanwhile. The command also refuses a date before today and a session with no exercises, and returns no day text (the chat agent tool for it is not registered yet). `takePlan` is `removePlan` that also returns `restore`, read and removed under one lock: the day's whole text when the plan took the whole file with it (the app's Undo writes it back with `planSession`, which is refused if the day got a file meanwhile, unless that file has only activities), null when the file stayed (cardio or notes) or the plan was refused, so those have no Undo. Both re-read the file when they run, so a set the coach logged since the page was read always wins, and refuse a day with sets. |
| `athletes/<id>/log/<date>.md` (warm-ups) | Logging, editing and deleting a warm-up set on Train | Only `## Warmup` (#971), see [Warm-up sets](#warm-up-sets). |
| `athletes/<id>/log/<date>.md` (swap or add during a workout) | Train (#967) | Only `## Plan` lines of that day change: a swap replaces every line of the old exercise (under its name or an alias) with one line for the new one, where the first was, keeping its planned reps; an added exercise is a new line of three sets of 8-12 after the last one (a day with no plan gets a `## Plan`). Weights come from the last time the new exercise was done. Refused, writing nothing, when the old exercise has a set or the new one is already on the day. `program.md` is not touched. |
| `athletes/<id>/program.md` | Splits screen | Only the edited session block, the rotation chain (the text after it on the line is kept), the title and description, or one `## Meta` line. A session saved unchanged is not rewritten. |
| `athletes/<id>/log/<date>.md` (session rename) | Splits screen, AI coach | Renaming a session changes the `session:` line of every logged and planned day that had the old name, and nothing else, so Next up and the coach keep counting those days (#915). |
| `athletes/<id>/splits/*.md` | Saved splits | Whole file (app-only folder; the coach ignores it). |
| `athletes/<id>/profile.md` | Profile screen | Only the `<!-- tallylift:profile -->` block. A profile saved unchanged is not rewritten, and a coach-only profile gets no empty block. |
| `exercises.md` | Exercises screen | Only that exercise's row. The coach's `Main` column is kept. The form holds one equipment and one muscle, so the coach's lists (`barbell; rack`, `quads; glutes; ...`) are kept while they still include the app's value. A row with nothing changed (an edit to cues or links only) is not rewritten. |
| `exercises.app.json` | Exercises screen | Whole file (app-only; the coach ignores it). |

The AI coach writes only through `lib/commands/`, which write through this same store, so every rule below holds for
its changes too (see [docs/agent.md](../../docs/agent.md)).

## Writing a log: what the coach plugin expects

The plugin's grammar lives in its `scripts/lib/parse-sets.mjs` and `scripts/lib/parse-log.mjs`; `test/store-helpers.ts` mirrors it.

- **Sets** are written `<load>x<reps>`: plain Latin `x`, no spaces (`80x5`, `BW+10x8`). A comma decimal from a phone keyboard (`62,5`) is written `62.5`. Reps are a whole number from 1; load is a number or `BW`, `BW+n`, `BW-n`, with no upper limit (Paul, 2026-12-20: a typed 300 kg is the person's call). The coach's `validate` calls more than 100 reps or 1000 kg implausible; the app leaves that call to it. The app refuses anything else (`AMRAP`, `8+`, `8.5`) with an error instead of writing a line the coach's `validate` rejects.
- **Status**: the coach only counts sets on a `done` day. Logging a set on a `planned` or `skipped` day (quoted or not) sets `status: done` (what `/coach:log` writes). Deleting every set sets it back to `planned`, because the coach rejects `done` with nothing logged; a day with `## Cardio` entries stays `done`, so its cardio still counts. If the day is then empty (an app-created day whose only set was deleted), the store removes its file.
- **Activities** (a run, a spin class, hockey) go under `## Cardio`, one line each, in the plugin's grammar `- <name> <n>min[ @rpe|Zn][, distance][, HH:MM][ — note]`: `- Spin 45min — 520 kcal, hard class`. The plugin has no calories field, so calories are written first in the note as `<n> kcal`. Minutes are a whole number from 1; a name the coach would read differently (one holding a duration or a dash) is refused. A day with only activities is created as `session: Cardio`, `status: done`, with no `## Actual`; the coach never counts it as a session (it is not a rotation day here either). Adding an activity to an existing day changes nothing else, not even `status:`. The line an activity delete hands back goes back through `appendActivity` as written, so zone, distance, time and a Russian `мин` survive an undo. The `## Cardio` heading is matched like the coach does (any case, `## Кардио` too), and a line counts when `trim()` starts with `- `. Deleting the last activity of a day with no sets turns `done` back to `planned`; a day left with nothing is removed (its whole file, so front matter keys the app does not know go with it; an undo recreates the minimal `session: Cardio` day). A delete passes the activity as the page showed it, and the store refuses with `StaleActivityError` (nothing written) when the activity at that place is a different one, as an edit of a set does with `StaleLogError`.
- **Notes** (#964) live in the one note after the dash of a `## Actual` line, which the coach accepts: the exercise's note first, then the sets' notes as `set <n>: <note>` (numbered within that line), `;` between them: `- Cable Curl: 20x10, 17.5x8 — felt strong; set 2: L8 R10`. A set note holds no `;`. A trailing `set <n>:` counts as a set note only when the line has a set n not already noted; anything else, hand-written included, stays part of the exercise's note. A newly typed exercise note can't pose as one (`set 1: slow` is written `set 1 - slow`). Saving a note rewrites the touched line: its sets are re-joined with `, ` and the tail is written after ` — `. Untouched notes are left as written. Deleting a set drops its note and renumbers the later ones. When a line loses its last set, its exercise note moves to another line of that exercise, and goes with the line only when there is none.
- **Editing or deleting a set** counts an exercise's sets the way the page shows them: across every `## Actual` line written under its name or one of its `exercises.md` aliases (`- Жим: 60x8` is a Bench Press line when the row lists `Жим`), and never counting a set written inside a `(miss: ...)` marker, which describes the line's last set (the coach's `validate` strips it the same way). The edited line keeps the name the coach wrote.
- **A new day** gets `date`, `session: Session` and `status: done` front matter and an `## Actual` section. A missing `## Actual` is added before `## Notes`, the coach's section order.
- **Kept as written**: `x<count>` shorthands and `@<rpe>` on sets the app does not touch (`100x5x3 @8` is only split into three sets when one of them is edited; the untouched ones keep `@8` in any spelling the coach accepts, `@8`, ` @ 8`, written back as ` @8`; the edited set drops it, since it described the old set), a trailing `(miss: ...)` marker (a set added after one goes on a new line, so the marker stays on the set it belongs to), the note after the dash, `## Cardio`, `## Notes` and extra front matter (`duration_min`, `feel`, ...).

## Warm-up sets

Warm-up logging is a setting, off by default. A logged warm-up set (#971) goes under `## Warmup`, between `## Plan` and `## Actual`, one `- <exercise>: <sets>` line
per exercise in the same grammar as `## Actual`. Nothing is planned there and nothing counts it: not set progress,
records, volume, last-time numbers or progression, and it never changes `status:` or moves the rotation.

- The coach plugin does not read the section. Its parser warns `unknown section "Warmup"` for such a day and reads the
  rest unchanged, so `validate` passes and its statistics never see warm-ups.
- Deleting the last warm-up removes the heading. A day with a logged warm-up is not empty, keeps its file, and its plan
  cannot be moved to another date (the warm-ups belong to the date), as with cardio and notes. Removing the plan keeps
  them.
- A warm-up for an exercise that is no longer in the day's plan and has no working set (swapped out, #967) stays in the
  file but is not shown.
- Text there that is not sets (a hand-written `- Bike 5 minutes`) is kept as written and pins nothing.
- Combining two copies of a day never drops or doubles warm-up sets: when they differ, the person picks.
- An app version from before #971 keeps the section but may remove a day file that holds nothing else.

## Supersets

Exercises done back to back (#971) are marked with a tag at the start of the note of their `## Plan` lines, and of the
Notes cell of their rows in `program.md`: `superset <letter>`, alone or followed by `;` and the rest of the note. The
same letter on neighbouring exercises of a day (or session) means they are one superset.

```md
## Plan
- Cable Lateral Raise: 10.2 x 10, 7.9 x 10 — superset A
- Katana Triceps Extension: 10.2 x 12, 7.9 x 12 — superset A; record L/R
```

- The coach plugin reads the tag as part of an ordinary note, so `validate` and its statistics are unchanged.
  `/coach:plan` may leave it off a plan it writes; the split in `program.md` keeps it for the next plan the app writes.
- Only one letter `A`-`Z` followed by `;` or the end of the note counts, in any case. "superset a bit heavy" is a note.
- A letter on an exercise whose neighbours lack it (moved apart, or the only one with it) is not a superset: it is kept
  as written and not shown.
- The split editor keeps the tag out of the Notes field and writes it back on save, so editing a note never drops it.
- A day planned from a session takes the session's tags, and nothing else from its Notes cells. Swapping an exercise
  during a workout gives the new one the old one's tag; "Save as a session" keeps the tags.
- "Superset with next" and "Remove from superset" on Train change only the tags of that day's `## Plan`; in the split
  editor only the tags of the Notes cells. The rest of each note stays.
- `## Actual` holds no tag, and the order sets were done across the two exercises is not recorded.
- Restoring a backup whose copy of a day lacks a superset the folder has counts as losing something from that day, so
  the app warns first.

## Reading: where the app is more tolerant than the coach

These differences are deliberate: the app reads hand-edited files without failing. They never show up in what the app writes.

| Input | App | Coach `validate` |
|---|---|---|
| Plan targets `9+`, `AMRAP`, `max`, `12–20` | Read as the planned reps | Not validated (Plan is free text for the coach) |
| ` - ` (single hyphen) before a note | Starts a note | Only `—`, `–` and `--` start a note |
| `@rpe`, `(miss: ...)` | Ignored when reading (sets keep load and reps; a set written inside the marker is not a set) | Parsed |
| `## Cardio` | Read as activities (`lib/cardio.ts`): name, minutes, calories, note; the rest of the line is kept | Parsed |

## Rotation

The rotation line is `- rotation: A → B → C`, then optional text the app keeps. A session name holding `\` `→` `,` `.` `;` `(` or `)` is written with a backslash in front of each (`Legs \(A\)`) and read back without it; a plain name is written as is, and a backslash before any other character is literal, so the coach's own files read as before (only a hand-written lone backslash right before one of those characters reads as an escape).

"Next up" counts the days the coach counts as sessions (its `isLifting`): `status: done` with at least one set in
`## Actual`. Sets on a `planned` or `skipped` day, and cardio-only days, don't move it (`lib/active.ts`
`startedHistory`, tested in `test/plan-next-up.test.ts`).

Next up follows "bump, don't skip" (`lib/active.ts` `dueIndex`). The app keeps the session that is *due* (the
rotation's first at the start) and the set of rotation sessions done out of turn since it became due. Walking the
counted days oldest first:

- the due session done: *due* moves to the next session in the rotation, passing over any in the set, and the set
  is emptied. If every other session is in the set (a whole cycle), *due* moves to the session right after the one
  just done, so Next up is never the session just done;
- another session in the rotation done: it joins the set, and the due session stays next;
- a session outside the rotation (a one-off or an activity): nothing. An activity never moves the rotation (decision
  2026-12-23, #572); the only thing an activity moves is a dated plan sitting on the day it is planned for (below).

Names compare case-insensitively. Out-of-turn sessions count only until the due one is done, so old repeats can't
change today's Next up. The coach plugin picks its next session by its own rule, which TallyLift does not change.
After a swap, the app's Next up and the coach's plan can differ; the app follows the rule above.

## Upcoming plans

A day file dated after today with `status: planned` and a `## Plan` is an upcoming plan (`upcomingPlans`, `lib/session.ts`).
`plannedDates(logs, today)`, and so the page's initial day, `planNext` and the chat's active day, leave days after
today out, so a plan ahead never replaces the day in progress or hides Next up. Train's newest-day check
ignores days after today too; the calendar shows them as planned. A day after today that already has sets is real data (a wrong date, a
coach log): it stays a planned day and shows as the day in progress. The format does not change.

**Several weeks at once (#876).** `planWeeks(program, logs, …)` (`lib/plans.ts`, pure) lays the rotation over chosen
weekdays in the 2 or 4 weeks from a start date, beginning with a chosen session; `plan_weeks` (`lib/commands/plans.ts`)
writes each day as `plan_session` does, so there is no new format. A day takes a plan when it has no file or only
activities; any other day is skipped, never overwritten, and its session goes to the next free day. A `## Plan` with
text the app cannot read as exercise lines is a plan too, so such a day is not "only activities" (`freePlan`), here or
for `plan_session`. Sessions with no exercises are passed over, and a paused or ended split is refused. A day taken
between the layout and its write stops the run (`already_exists`); the plans written stay. `undoPlanWeeks`
(`revertPlan`) puts each written day back byte for byte as it was, and leaves any day whose file changed in any way
since.

**Missed plans move along ("bump, don't skip", #577).** A dated plan is *missed* when its date is before today, it is
`status: planned` with a `## Plan`, and it has no set, no `## Cardio` and no `## Notes` (those belong to their date, so
such a day is left alone). When Train opens, `bumpMissed(logs, today)` (`lib/plans.ts`, pure) lists the moves and
`applyBumpMissed` (`lib/commands/plans.ts`) runs them through `move_plan`, last plan first. The missed plans and every
upcoming plan shift forward by as many places as were missed, each onto the next planned date, so no session is
skipped and the gaps between plans stay; the last ones take the next days with no file after the final plan (from
today when nothing that can move is planned ahead; a day with a file is never used). An upcoming plan with cardio or
notes written on it cannot move: it keeps its day and the others go around it (#910). No plan missed: nothing is read twice and
nothing is written, and it asks nothing. A refusal (a set logged meanwhile, a file that appeared) stops the run: what
moved is a valid set of plans and the rest is worked out again from the files next time. Only `date:` and the file name
change, as with any `movePlan`. "Cardio or notes written on it" is the store's own test (any non-blank line under
`## Cardio` or `## Notes`), the same one `bumpMissed` uses (`ParsedLog.held`), so a plan counted as missed is never
refused for that reason. A past plan that cannot move for that reason is not Train's day in progress either:
`plannedDates` leaves it out (#599) and Train goes on to the next session; it stays in Results as Not done. Known
residue: `movePlan` writes the new file before it removes the old one, so a kill between the two leaves the plan on
both days; the next open then treats both as plans and shifts them like any other, so that session can show twice.
The person removes the extra copy. A missed plan goes onto the next *planned* date, so with a
plan ahead and today free it takes that plan's date, not today.

**Training early (#878).** When today has nothing planned (no file, or activities only) and the session being done is
the one in the *nearest* upcoming plan, that plan moves to today before the workout starts (`earlyPlanDate`,
`pullPlanForward`): Train's **Start** and **Do a different session**, and the AI coach's `start_session` and
`swap_session` for today. It is a `movePlan`, so only `date:` and the file name change, and a plan with cardio or notes
on it stays. One difference from `move_plan`: a today with only activities takes the plan (`planOntoActivities`,
`status: planned`). The activity day's sections and front matter are added to the moved file, so nothing is dropped
except one of two values for a key both have: the activity day's wins, except for `date`, `session` and `status`. Another session, or a match that is not the nearest plan, moves nothing.
Other plans stay on their dates. Train says so in a toast. Log a workout, Quick add and a day chosen by date move
nothing.

**An activity on a day with a planned session (#572).** Add activity takes a day, today or later. For a day *after
today* that holds an unstarted plan (`status: planned`, a `## Plan`, no set, no cardio or notes), `bumpForActivity`
(`lib/plans.ts`, pure) lists the moves and `makeRoomForActivity` (`lib/commands/plans.ts`) runs them through
`move_plan`, last plan first: that plan and every later one go to the next planned date, the last onto the next day
with no file after the final plan. Only then is the activity written, so the day becomes a cardio-only day
(`session: Cardio`, `status: done`) and no session is skipped. A refusal stops the run and writes no activity (what
moved is a valid set of plans). A later plan with cardio or notes written on it cannot move, so it stays and the others go around it. Today's own plan, a day with no plan, and a day that already has cardio or notes (a plan day with an activity already on it keeps its plan too) move
nothing: the activity is just added, as before. The moved plans have no Undo; the person moves them back with Change day. The form says which session it will move before saving, and the
toast says it moved. The format does not change.

What was checked and what was not:

- Read: the training repo's `coach-ui` builds the date it is given (`node coach-ui/render.mjs <date>`), so a file with
  a later date is never picked by it; its `plannedDates` and "newest day" index logic is the old copy of `lib/session.ts`
  and would open a future plan if it is asked for the index.
- **Outside TallyLift's control**: the coach plugin's planner and log skills (their source is not in this repo, and
  TallyLift changes only its own code). If `/coach:plan` or `/coach:log` take "the newest file" as the day to work on,
  a future-dated planned file could be chosen over today. `status: planned` alone is not new (the app already writes it).
  Safer fallback if it ever shows: keep plans in a separate file outside `log/`.
- The date is the device's local one and the cached index refreshes on a write, a sync or window focus, so just after
  midnight it can lag until then.
- A future-dated plan can't be opened by date on Train until the picker lands (#575). The store commands (#574) exist: `plan_session`, `move_plan`, `remove_plan` in `lib/commands/plans.ts`.

## Forward compatibility

Updates keep the user's data folder, so a new version must open what every older version wrote.

- **New versions read all older formats.** `test/fixtures/formats/v<x.y>/` is a made-up data folder written by release `x.y`; `test/format-compat.test.ts` opens each one.
- **Unknown content is kept, never dropped.** A field, a front matter key, a `## Meta` line, a section or a sidecar entry this version does not understand is read without failing and written back as it was.
- **Downgrades are not supported.** An older app may not understand files a newer one wrote; uninstalling and reinstalling the older version is the way back.
- **A release that changes the format adds a new fixture folder in the same PR**, and never edits an old one. The fixtures hold no real training data.

## Known gaps

- `## Факт` / `## План` (Russian section names) are not read. Paul's data is English.
- A line written under an alias (`- squats: 100x5`) is shown under its canonical name, but editing or deleting one of its sets in the app fails with "no set N". Adding a set starts a new line with the canonical name. The coach always writes canonical names, so this only affects hand-written lines.
- A day created by the app without a plan has `session: Session`; the coach would infer the session name from the rotation.

## Several writers

The coach, another device or a sync can change a day while the app has it open.

- Writes to one file run one at a time, so two quick saves can't both start from the old text.
- **Adding a set** re-reads the file just before writing, so a change made elsewhere is always kept.
- **Editing or deleting a set** uses a set number from the page, so the page passes the set it showed there (`updateSet(..., expected)`). If the file has another set at that number, the store throws `StaleLogError` ("... changed in 2026-12-12.md since it was opened, so nothing was saved ...") and writes nothing. A change to anything else in the file is kept and the edit applies. Without `expected` the store falls back to the text it last read, which is weaker: any screen's read counts. `src/Workout.tsx` should pass `expected` (screens silo).

## `lib/` against `training/coach-ui/lib`

TallyLift's `lib/` started as a copy of `coach-ui/lib` in the `training` repo. Compared on 2026-12-14:

| File | Difference | Status |
|---|---|---|
| `parse-log.ts`, `parse-review.ts`, `api.ts`, `store/types.ts` | None | Same |
| `session.ts` | `shortDate` uses `dates.formatDate` ("Dec. 11 '26", the app's date style); a new `rangeDate` keeps coach-ui's "8 Dec" form | Explained: the app's own date style. `review.ts` uses `rangeDate`, so review periods read exactly as on coach-ui (tested) |
| `review.ts` | Uses `rangeDate` where coach-ui uses `shortDate` | Explained: same output as coach-ui |
| `types.ts` | `ExerciseDisplay` has optional extra fields (aliases, muscles, equipment, level, cues, links, archived, custom) | Explained: a superset; coach-ui ignores them |
| `store/file-store.ts` (coach-ui) vs `store/fs-store.ts` | coach-ui: read-only over `node:fs`, watches for the dev server, throws when an athlete has no log folder. App: reads and writes over `DataFs` (Tauri, Node or memory), a missing log folder is no logs yet | Explained: the app must run without Node and must start with an empty folder |
| `vite-plugin-session.ts` | Only in coach-ui (dev server API) | Explained: the app builds pages in the client from the store |
| `active.ts`, `dates.ts`, `exercise-edit.ts`, `log-set.ts`, `profile.ts`, `program.ts`, `templates.ts`, `units.ts` | Only in the app | App features (logging, splits, profile, units) |

None of these change how a file is read, so a folder reads the same in both.
