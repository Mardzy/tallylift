# src-tauri/: desktop and Android app

The Tauri 2 shell. All app logic lives in the web UI ([`src/`](../src/README.md), [`lib/`](../lib/README.md)); Rust
only registers plugins: **dialog** (pick the data folder), **fs** (read and write the markdown files),
**persisted-scope** (remember picked folders), **opener** (open https links in the system browser; the capability allows
https only) and **keyring-store** (secrets, on every platform; see
[`docs/native/secret-storage.md`](../docs/native/secret-storage.md)). On Android only there is also **update-install**, our own plugin
([`plugins/update-install/`](plugins/update-install/README.md)) that downloads, checks and installs TallyLift's own updates, and **speech**
([`plugins/speech/`](plugins/speech/)), which listens for one phrase through Android's speech recognizer for the AI coach's mic button.

| Command | What |
|---|---|
| `pnpm desktop` | Desktop app (`tauri dev`) |
| `pnpm android:init` | One time: generate the Android project |
| `pnpm android` | Run on the connected phone or emulator, with live reload |
| `pnpm android:build` | Release APK, signed with your keystore (fails without one) |
| `pnpm android:build:debug` | Debug APK |

## Cargo and company mirrors

The commands above go through `scripts/with-cargo.sh`. If `~/.cargo/config.toml` redirects crates.io to a mirror, it
uses a separate `CARGO_HOME` (`~/.cache/tallylift/cargo`) for the run and leaves your global config alone; the first
run downloads crates again. `TALLYLIFT_USE_GLOBAL_CARGO=1` opts out. If you run `tauri` directly, prefix it with
`sh scripts/with-cargo.sh`.

## Run on desktop (Mac, Apple Silicon)

```sh
pnpm install
pnpm desktop
```

Pick how to start (see [First run](../src/README.md#first-run)), then log a set on Train: it is written to the day's
`## Actual`. Open the `.md` file to confirm.

## Run on an Android phone

Prerequisites: Android Studio, the SDK and NDK, `JAVA_HOME`, `ANDROID_HOME`, `NDK_HOME`, adb, and the Rust Android
targets:

```sh
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

1. On the phone, enable Developer options and USB debugging, plug it in and accept the prompt. `adb devices` must list it.
2. The Android project is committed in `src-tauri/gen/android`. Only if you need to regenerate it (rare), run:
   ```sh
   pnpm install
   pnpm android:init
   ```
3. Run it on the phone (Tauri serves the UI to the phone over your network):
   ```sh
   pnpm android
   ```
   or build and install a debug APK: `pnpm android:build:debug`, then
   `adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk`.
4. In the app tap **Try with sample data**, open an exercise on Train and save a set.
5. Check the file on the phone (debug builds allow `run-as`):
   ```sh
   adb shell run-as app.tallylift find . -name "$(date +%F).md"
   adb shell run-as app.tallylift cat <path printed above>
   ```

Then close and reopen the app and check the set is still there. The [e2e tests](../e2e/README.md) can't cover any of
this. The full pass to run after any native change (install, log a set, close and reopen, read the file) is
[`docs/native/android-device-checklist.md`](../docs/native/android-device-checklist.md).

## More docs

The Rust checks are in [docs/ci.md](../docs/ci.md); signing and releases are in
[docs/releasing.md](../docs/releasing.md#local-signed-android-build). Content security policy:
[docs/native/csp.md](../docs/native/csp.md).

## Troubleshooting

- **`forbidden path: …/.coach.json … not allowed on the scope`**: the fs scope. The data folder holds dotfiles
  (`.coach.json`), which Tauri's scope globs skip by default, and Android's app dir is not under `$APPDATA`. Fixed by
  `plugins.fs.requireLiteralLeadingDot: false` in `tauri.conf.json` and the explicit app-dir entries in
  `capabilities/fs-scope-android.json`. A folder picked with the dialog is added to the scope at runtime, so the same dotfile
  setting applies on desktop.
- **Android fs scope (background).** Picked folders are granted at runtime and persisted-scope restores them. The static scope covers
  only the app's own folders: `$APPDATA`, `$APPLOCALDATA` and `$APPCONFIG` on desktop (`capabilities/fs-scope-desktop.json`),
  literal app data dirs on Android (`capabilities/fs-scope-android.json`). No `$` variables there: resolving one asks
  Kotlin while Tauri holds its locks, and the app can freeze (#857). Android has no user-visible data folder (the picker
  returns `content://` URIs): see [`docs/native/android-folder-access.md`](../docs/native/android-folder-access.md).
- **Cargo can't fetch crates (company mirror)**: see [Cargo and company mirrors](#cargo-and-company-mirrors).
- **`tauri: command not found`**: `pnpm install` failed first. Fix that and run it again (see
  [setup](../CONTRIBUTING.md#setup)).
