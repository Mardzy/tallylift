# The data contract

TallyLift and the coach plugin read and write the same data folder. Paul's real logs go through this layer, so
these rules are tested (`pnpm test test/store`) and any change to them goes through this file first.

| Test file | What it locks |
|---|---|
| `test/store-roundtrip.test.ts` | With nothing changed, every file in `sample-data/` and in the coach fixtures comes back byte for byte: logs, `program.md`, `profile.md`, `exercises.md`, directly and through the store. |
| `test/store-contract.test.ts` | Reading what the coach writes, and writing what the coach would write for the same set, checked against a copy of the coach's own log grammar. Fixtures in `test/fixtures/coach/` are anonymised copies of the shapes in the `training` repo (athlete "alex", made-up numbers). |
| `test/store-concurrency.test.ts` | A day's file that changed since the app read it never loses that change. |

## Files

| File | Written by the app | How |
|---|---|---|
| `athletes/<id>/log/<date>.md` | Logging, editing and deleting a set; planning a day | Only the touched `## Actual` line and the `status:` line change. Everything else stays byte for byte. |
| `athletes/<id>/program.md` | Splits screen | Only the edited session block, the rotation chain (the text after it on the line is kept), the title and description, or one `## Meta` line. A session saved unchanged is not rewritten. |
| `athletes/<id>/splits/*.md` | Saved splits | Whole file (app-only folder; the coach ignores it). |
| `athletes/<id>/profile.md` | Profile screen | Only the `<!-- tallylift:profile -->` block. A profile saved unchanged is not rewritten, and a coach-only profile gets no empty block. |
| `exercises.md` | Exercises screen | Only that exercise's row; the coach's `Main` column is kept, and a row whose aliases, equipment and muscles did not change is not rewritten. |
| `exercises.app.json` | Exercises screen | Whole file (app-only; the coach ignores it). |

## Writing a log: what the coach plugin expects

The plugin's grammar lives in its `scripts/lib/parse-sets.mjs` and `scripts/lib/parse-log.mjs`; `test/store-helpers.ts` mirrors it.

- **Sets** are written `<load>x<reps>`: plain Latin `x`, no spaces (`80x5`, `BW+10x8`). Reps are a whole number from 1 to 100; load is a number up to 1000 or `BW`, `BW+n`, `BW-n`. The app refuses anything else (`AMRAP`, `8+`, `8.5`) with an error instead of writing a line the coach's `validate` rejects.
- **Status**: the coach only counts sets on a `done` day. Logging the first set on a `planned` day sets `status: done` (what `/coach:log` writes). Deleting every set of a day that has a `## Plan` sets it back to `planned`, because the coach rejects `done` with an empty `## Actual`.
- **A new day** gets `date`, `session: Session` and `status: done` front matter and an `## Actual` section. A missing `## Actual` is added before `## Notes`, the coach's section order.
- **Kept as written**: `x<count>` shorthands and `@<rpe>` on sets the app does not touch (`100x5x3 @8` is only split into three sets when one of them is edited, and each keeps its `@8`), a trailing `(miss: ...)` marker (a set added after one goes on a new line, so the marker stays on the set it belongs to), the note after the dash, `## Cardio`, `## Notes` and extra front matter (`duration_min`, `feel`, ...).

## Reading: where the app is more tolerant than the coach

These differences are deliberate: the app reads hand-edited files without failing. They never show up in what the app writes.

| Input | App | Coach `validate` |
|---|---|---|
| Plan targets `9+`, `AMRAP`, `max`, `12–20` | Read as the planned reps | Not validated (Plan is free text for the coach) |
| ` - ` (single hyphen) before a note | Starts a note | Only `—`, `–` and `--` start a note |
| `@rpe`, `(miss: ...)` | Ignored when reading (sets keep load and reps) | Parsed |
| `## Cardio` | Ignored | Parsed |

## Known gaps

- `## Факт` / `## План` (Russian section names) are not read. Paul's data is English.
- A line written under an alias (`- squats: 100x5`) is shown under its canonical name, but editing or deleting one of its sets in the app fails with "no set N". Adding a set starts a new line with the canonical name. The coach always writes canonical names, so this only affects hand-written lines.
- A day created by the app without a plan has `session: Session`; the coach would infer the session name from the rotation.

## Several writers

The coach, another device or a sync can change a day while the app has it open.

- Writes to one file run one at a time, so two quick saves can't both start from the old text.
- **Adding a set** re-reads the file just before writing, so a change made elsewhere is always kept.
- **Editing or deleting a set** uses a set number from the page. If that exercise's sets changed in the file since the app last read the logs, the store throws `StaleLogError` ("... changed in 2026-12-12.md since it was opened, so nothing was saved ...") and writes nothing; the edit goes through once the logs are read again. A change to anything else in the file is kept and the edit applies.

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
