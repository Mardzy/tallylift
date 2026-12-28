# lib/: parsers, store and plan engine

Everything here is plain TypeScript with no UI: it turns the [data folder](../docs/data-format.md) into the data the
screens show, and writes changes back. Most files are pure functions (text in, text or data out) so they are easy to
test; only `store/` touches files.

Nothing here returns text for the screen. Results the UI explains (a plan's validation problems, for example) are
codes, and each feature's `strings.ts` turns them into words ([conventions](../docs/conventions.md#text)).

## Relation to `training/coach-ui/lib`

`lib/` started as a copy of the `training` repo's `coach-ui/lib` (no changes were made to the original). The shared
files are `api.ts`, `parse-log.ts`, `parse-review.ts`, `review.ts`, `session.ts`, `types.ts` and `store/`; the rest
are TallyLift's own. Dropped from the copy: `render.mjs` single-file pages, the dev server API plugin
(`vite-plugin-session.ts`) and the two render tests, since the Tauri build replaces them.

Until the two are shared as a package, **a parser fix in one must be mirrored in the other**, or the formats drift.

## Files

| File | What | Silo |
|---|---|---|
| `store/types.ts` | `TrainingStore`: the one interface everything reads data through | 1 |
| `store/fs-store.ts` | `TrainingStore` over a small `DataFs` interface (read, write, list files, list folders, exists, mkdirp, remove) | 1 |
| `store/memory-fs.ts` | `DataFs` in memory: the browser demo and tests | 1 |
| `store/node-fs.ts` | `DataFs` over a folder with `node:fs`: tests and scripts | 1 |
| `store/synced-fs.ts` | `DataFs` over a local copy, synced with a GitHub repo: queue, one-commit pushes, merges and conflicts | sync (#16) |
| `store/sync-guards.ts` | Checks on log files before a merge result or a push is accepted (no doubled exercises, no damaged files) | sync (#16) |
| `store/github-api.ts`, `store/merge3.ts`, `store/git-sha.ts` | GitHub REST calls, line-based three-way merge, git blob ids | sync (#16) |
| `commands/` | One command per change (`defineCommand`): a strict zod schema in the person's units that validates forms and becomes the AI coach's tool schema (`toToolSchema`), a `run` over the store, and codes (`codes.ts`) instead of sentences. `createCommandRunner` records each file a command wrote, before and after, for undo. Tests sit next to it (`pnpm test lib/commands`) | 1 |
| `agent/` | The AI coach's engine, with no UI: the Messages API client (`client.ts`, the only SDK import), the loop (`loop.ts`), the system prompt, Undo (`undo.ts`), and `tools/` (read and write tools over `lib/commands/`, with the guards). How it works and how to add a tool: [docs/agent.md](../docs/agent.md). Tests sit next to it (`pnpm test lib/agent`) | 1 |
| `export-zip.ts` | `exportZip(fs)`: every file of the data folder, plus set-aside sync conflict copies, as a stored zip named `tallylift-YYYY-MM-DD.zip`; never a token or key (and from the app's own folder only the data files), and it returns the data files it left out (#307) | 1 |
| `import-zip.ts` | `readBackupZip(bytes)`: reads an exported zip back to its files and checks all of it before anything is written; refuses with a code (#972) | 1 |
| `restore-backup.ts` | `planRestore` and `applyRestore`: which files of a read backup are new or differ, and writing them, put back if a write fails; only sample files the caller names are removed (#973, #1004) | 1 |
| `parse-log.ts` | Parse one day's log | 1 |
| `log-set.ts` | Add, edit or delete a set in a day's `## Actual` | 1 |
| `cardio.ts`, `cardio-line.ts` | Activities in a day's `## Cardio`: read a line, add or remove one, plan a session over a cardio-only day, the names used before | 1 |
| `profile.ts` | The app's block in `profile.md` | 1 |
| `exercise-edit.ts` | Create, edit, archive and delete exercises (`exercises.md` rows, `exercises.app.json`) | 1 |
| `program.ts` | `program.md`: file read and write (silo 1), split and rotation (silo 2) | 1, 2 |
| `templates.ts` | Popular splits as editable examples, and the split builder's logic | 2 |
| `starting-weight.ts` | The starting weight of an exercise never logged, for the builder and Today | 2 |
| `active.ts` | What Today shows: the day in progress or planned, else the next session of the split, each set at its weight from last time | 2 |
| `set-scheme.ts` | A program's "Sets x Reps" cell (the app's or the coach's prose) as one rep target per set | 2 |
| `program-rules.ts` | The bullets of a split's progression rules, as Train shows them | 2 |
| `session.ts` | Parsed logs to the data one session page shows | 2 |
| `plans.ts` | Dated plans: the rotation laid over weekdays (#876), which are missed and the moves that bump them along (#577) | 2 |
| `plan-edit.ts` | Swap or add an exercise on one day's plan during a workout (#967) | 3 |
| `dates.ts` | yyyy-mm-dd for people, yyyy-mm-dd in files | 2 |
| `progress.ts` | Personal records and weekly sets per muscle from the logged days (#970) | 4 |
| `review.ts`, `parse-review.ts` | `/coach:review` files to the review page's data | 4 |
| `units.ts` | Metric or imperial on screen; files always hold kg and cm | 6 |
| `api.ts` | Builds session, index and review data from a store (once the dev server's JSON API) | shared |
| `types.ts` | The data model shared by `lib/` and `src/` | shared |

## Store

The app never reads files directly. Screens call hooks in [`src/data/`](../src/README.md#data), which use a
`TrainingStore`, which talks only to `DataFs`. Today there are four `DataFs`: Tauri's fs plugin
(`src/data/tauri-fs.ts`), memory, Node and GitHub sync (`store/synced-fs.ts`, over one of the others). **Another
backend, such as a cloud folder, means writing another `DataFs` (or store), nothing else.**

## Known limits

- **Data is re-read and re-parsed on every refresh.** Fine for dozens of logs; revisit for years of history on a phone.
- **Concurrent edits.** Adding a set is read-modify-write on a whole file, so two devices editing the same day
  through a plain synced folder can overwrite each other. GitHub sync doesn't: it merges both edits line by line, and
  when it can't merge them safely (both changed the same lines) it holds the file as a conflict for the person to pick
  a side (`store/synced-fs.ts`).
