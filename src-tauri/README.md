# src-tauri/: desktop and Android app

The Tauri 2 shell. All app logic lives in the web UI ([`src/`](../src/README.md), [`lib/`](../lib/README.md)); Rust
only registers plugins: **dialog** (pick the data folder), **fs** (read and write the markdown files),
**persisted-scope** (remember picked folders) and, on Android and macOS only, **keyring-store** (secrets, see
[`docs/native/secret-storage.md`](../docs/native/secret-storage.md)).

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

## CI

`.github/workflows/tauri.yml` runs `cargo check` on `src-tauri` for desktop Linux and Android (aarch64) whenever
`src-tauri/` or the dependencies change. To run the same check locally: `pnpm build && cd src-tauri && cargo check`.

## Troubleshooting

- **`forbidden path: …/.coach.json … not allowed on the scope`**: the fs scope. The data folder holds dotfiles
  (`.coach.json`), which Tauri's scope globs skip by default, and Android's app dir is not under `$APPDATA`. Fixed by
  `plugins.fs.requireLiteralLeadingDot: false` in `tauri.conf.json` and the explicit app-dir entries in
  `capabilities/default.json`. A folder picked with the dialog is added to the scope at runtime, so the same dotfile
  setting applies on desktop.
- **Cargo can't fetch crates (company mirror)**: see [Cargo and company mirrors](#cargo-and-company-mirrors).
- **`tauri: command not found`**: `pnpm install` failed first. Fix that and run it again (see
  [setup](../CONTRIBUTING.md#setup)).

## Status

Checked in a Linux container with no phone and no Android SDK: `cargo check` passes for `src-tauri` (Tauri 2.13),
which also validates the capability and permission config.

**Not verified yet:** `tauri dev` on a Mac, any Android build, and the real file picker and fs plugin on a device.
Treat the steps above as untested until they have been run.

## Known risks

1. **Android folder picking (biggest).** The Android picker returns `content://` (Storage Access Framework) URIs, and
   Tauri's fs plugin is not expected to list or join paths under a picked tree, so Android defaults to app-private
   storage. A real user-chosen folder on Android would need a small Kotlin or Rust plugin over SAF; instead, GitHub
   sync (`lib/store/synced-fs.ts`, #16) keeps app storage as the offline copy and syncs it with the `training` repo.
   The options that were weighed for a user-visible or synced folder are in
   [`docs/native/android-folder-access.md`](../docs/native/android-folder-access.md).
2. **App storage is not user-visible** on Android without `adb run-as` (debug builds only). Fine for testing, not for
   a product.
3. **fs scope.** Picked folders are granted at runtime and persisted-scope restores them. The static scope covers only
   the app's own folders: `$APPDATA`, `$APPLOCALDATA`, `$APPCONFIG` and the Android app data dirs
   (`/data/user/0/app.tallylift`, `/data/data/app.tallylift`).


## Release APK (signed)

The release build is signed with a keystore that is never committed. Provide it through environment variables:

```sh
export ANDROID_KEYSTORE_PATH=/path/to/tallylift-release.jks
export ANDROID_KEYSTORE_PASSWORD=...
export ANDROID_KEY_ALIAS=...
export ANDROID_KEY_PASSWORD=...
pnpm android:build
```

or put `storeFile`, `storePassword`, `keyAlias` and `keyPassword` in `src-tauri/gen/android/keystore.properties`
(git-ignored; `storeFile` must be an **absolute path**, Gradle would otherwise resolve it relative to `app/`). Without them `pnpm android:build` **fails** at once (`scripts/check-android-signing.ts`, before the Rust build) with "Release signing is not configured"; it never produces an
unsigned or debug-signed APK. The APK is `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`.

`versionName` and `versionCode` come from the app version (set it with `pnpm version:set x.y.z`, which keeps `package.json`, `tauri.conf.json` and `Cargo.toml` in step, see [releasing](../docs/releasing.md); `versionCode` = major × 1,000,000 +
minor × 1,000 + patch), so a newer version always installs over an older one. Permissions: only `INTERNET`. `minSdk` is 24. `allowBackup` is off: the app keeps no data worth cloud-restoring (the training data folder is the user's own, the GitHub token must not travel to another device).
