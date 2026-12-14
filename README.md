# TallyLift (feasibility spike)

A training log app: Tauri 2 shell around the React UI from the `training` repo's `coach-ui`. It reads the
coach plugin's markdown data folder **at runtime** and writes sets back to it in the same log format.

Spike scope only: see sessions, log one set, see it saved. No rest timer, no gym profiles, no sync.

## What is in here

| Path | What |
|---|---|
| `src/`, `lib/` | Session page UI and parsers, adapted from `training/coach-ui` (no changes to the original). |
| `lib/store/fs-store.ts` | `TrainingStore` over a small `DataFs` interface (read, write, list, exists, mkdir). Local files today; a cloud-folder or GitHub store means writing another `DataFs`/store, nothing else. |
| `lib/log-set.ts` | Appends a set to a day's `## Actual` (extends the exercise's line before any note, or adds a line; creates the file if missing). |
| `src/LogSet.tsx` | The one new screen: date, exercise, weight, reps, Save, then reads the file back. |
| `src/data/tauri-fs.ts` | `DataFs` via Tauri's fs plugin. `src/data/sample.ts` seeds the bundled fake data. |
| `sample-data/` | Small **fake** data (athlete "sam"). Never put real logs or `profile.md` in this repo. |
| `src-tauri/` | Rust shell: registers the dialog, fs and persisted-scope plugins, nothing else. |

Data folder layout (same as the coach plugin): `.coach.json`, `athletes/<id>/log/YYYY-MM-DD.md`, optional `exercises.md` (aliases).
Display names for exercises come from the bundled `exercises.json`.

## Checks (no phone needed)

```sh
corepack enable      # once: provides the pnpm version pinned in package.json
fnm use             # reads .nvmrc (Node 24 LTS); `fnm env --use-on-cd` switches per folder
pnpm install
pnpm check      # typecheck + 27 tests (parsers, session builder, log-a-set)
pnpm e2e        # end-to-end tests: real UI in Chromium at phone width (first time: pnpm exec playwright install chromium)
pnpm web        # http://localhost:5173, demo with in-memory sample data (nothing is written to disk)
```

## Run on desktop (Mac, Apple Silicon)

```sh
pnpm install
pnpm desktop
```

First launch shows a welcome screen, then **Build my split** (a five-step wizard that writes `program.md` and today's
planned session), **Start empty**, or **Try with sample data**. On the desktop app, **Use an existing data folder** picks a
folder holding `.coach.json` and `athletes/`; to try it, copy `sample-data/` somewhere. The choice is remembered, and
Settings > Data folder returns to the welcome screen. Today shows the active workout: log a set and it is written to the
day's `## Actual`; open the `.md` file to confirm.

## Run on an Android phone (USB debugging)

Prereqs (already set up): Android Studio, SDK + NDK, `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`, adb, and Rust Android targets:

```sh
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

1. Phone: enable Developer options and USB debugging, plug in, accept the prompt. `adb devices` must list it.
2. One time, generate the Android project (creates `src-tauri/gen/android`; commit it if it works):
   ```sh
   pnpm install
   pnpm android:init
   ```
3. Run it on the phone (Tauri serves the UI to the phone over your network):
   ```sh
   pnpm android
   ```
   or build and install a debug APK: `pnpm android:build` then
   `adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`.
4. In the app tap **Try with sample data**, open an exercise on the Train tab and save a set.
5. Check the file on the phone (debug builds allow `run-as`):
   ```sh
   adb shell run-as app.tallylift.spike find . -name "$(date +%F).md"
   adb shell run-as app.tallylift.spike cat <path printed above>
   ```

The full pass to run after any native change (install, log a set, close and reopen, read the file) is
[`docs/native/android-device-checklist.md`](docs/native/android-device-checklist.md). On Android the data lives in app
storage for now; the options for a user-visible or synced folder are in
[`docs/native/android-folder-access.md`](docs/native/android-folder-access.md).

CI (`.github/workflows/tauri.yml`) runs `cargo check` on `src-tauri` for desktop Linux and Android (aarch64) whenever
`src-tauri/` or the dependencies change. To run the same check locally: `pnpm build && cd src-tauri && cargo check`.

## Screens

Bottom navigation (hash routes, so deep links and Back work): **Today** (`#/today`, the active workout: one in progress,
else today's planned session, else the next session of the split's rotation; the day picker opens any other day),
**Exercises**, **History**, and a hamburger menu with **Profile** (details, bodyweight, body measurements), **Quick add**,
**Splits** (sessions, exercises and rotation), **About and credits** and **Settings** (theme, units, left-handed mode, data
folder). The old `#/sessions` link redirects to Today.

## Short commands

| Command | What |
|---|---|
| `pnpm web` | Browser demo (sample data kept in localStorage) |
| `pnpm desktop` | Desktop app (Tauri) |
| `pnpm android:init` | One-time: generate the Android project |
| `pnpm android` | Run on the connected phone/emulator with live reload |
| `pnpm android:build` | Debug APK |
| `pnpm check` / `pnpm e2e` | Typecheck + unit tests / end-to-end tests |

The desktop and Android commands go through `scripts/with-cargo.sh`: if `~/.cargo/config.toml` redirects crates.io to a mirror,
it uses a separate `CARGO_HOME` (`~/.cache/tallylift/cargo`) for the run and leaves your global config alone
(`TALLYLIFT_USE_GLOBAL_CARGO=1` opts out). The first run downloads crates again.

## End-to-end tests

`e2e/` drives the real UI in Chromium at 390×800 (touch) against the browser demo's sample data, and runs in CI on every push.
It covers: open the session with prefilled targets and number keypads, log sets and stay on the exercise, switch between exercises
in any order, edit and delete a set, bad-input handling, mark done and reopen, steppers, and persistence (data, tab and selected
exercise) across a reload; any console error fails a test. The demo keeps its data in the browser's localStorage (clear site data to reset).

**E2E cannot cover** the Tauri shell: the real folder picker, the fs plugin and its scope, Android WebView quirks (safe-area insets,
keyboard, back button), app-private storage, and the APK itself. Those need a device or emulator pass: log a set, close and reopen the app,
and check the file with `adb run-as` (see above).

## Troubleshooting

- **`forbidden path: …/.coach.json … not allowed on the scope`**: fs scope. The data folder holds dotfiles (`.coach.json`), which Tauri's
  scope globs skip by default, and Android's app dir is not under `$APPDATA`. Fixed by `plugins.fs.requireLiteralLeadingDot: false` in
  `src-tauri/tauri.conf.json` and the explicit app-dir entries in `src-tauri/capabilities/default.json`. A folder picked with the
  dialog is added to the scope at runtime, so the same dotfile setting applies on desktop.
- **Cargo can't fetch crates (company mirror)**: the short commands handle this automatically (see above). If you run `tauri` directly,
  prefix it with `sh scripts/with-cargo.sh`.
- **`tauri: command not found`**: `pnpm install` failed first; fix that and re-run (see the pnpm and Node notes above).

## Status: what worked, what didn't, risks

**Verified here (Linux container, no phone, no Android SDK):**
- `pnpm check` passes (typecheck + 27 tests); `pnpm build` produces `dist/`.
- The whole loop works in a browser against the in-memory store (screenshot-checked at phone width): sessions render
  from runtime data, a logged set is written in log format and the exercise shows as done.
- `cargo check` passes for `src-tauri` on Linux (Tauri 2.13), which also validates the capability/permission config.

**Not verified (needs your machine):** `tauri dev` on Mac, any Android build, and the real file picker and fs plugin
on a device. Treat the Android steps above as untested until you run them.

**Risks**
1. **Android folder picking (biggest).** The Android picker returns `content://` (Storage Access Framework) URIs, and
   Tauri's fs plugin is not expected to list or join paths under a picked tree. The spike therefore defaults on Android to
   app-private storage. A real "user-chosen folder" on Android likely needs a small Kotlin/Rust plugin over SAF, or a
   cloud/GitHub store instead of raw folders. Decide this before building more.
2. **App-private storage is not user-visible** on Android without `adb run-as` (debug builds only); fine for a spike, not a product.
3. **fs scope.** Picked folders are granted at runtime (persisted-scope restores them); the static scope covers `$APPDATA`, `$APPLOCALDATA`, `$APPCONFIG` and the Android app data dirs (`/data/user/0/app.tallylift.spike`, `/data/data/app.tallylift.spike`).
4. **Data is re-read and re-parsed on every refresh.** Fine for dozens of logs; revisit for years of history on a phone.
5. **Format drift.** `lib/` is a copy of `training/coach-ui/lib`; parser fixes must be mirrored until it is shared as a package.
6. **Concurrent edits.** Appending a set is read-modify-write on a whole file; two devices editing the same day (e.g. via a synced folder) can overwrite each other.
7. Logging onto a day whose `status` is `planned` leaves it `planned`, so "Previous" on later sessions ignores it until it is marked `done` (existing coach-ui rule). Days created by logging are `status: done`.
8. Dropped from the copy: `render.mjs` single-file pages, the dev server API plugin and the two render tests (the Tauri build replaces them).
