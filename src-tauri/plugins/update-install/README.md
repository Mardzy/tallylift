# update-install: TallyLift's own Android updater

A local Tauri plugin, Android only (the app depends on it only for `target_os = "android"`, so desktop and web builds
never compile it). It is the native half of the in-app update ([#524](https://github.com/Mardzy/tallylift/issues/524),
this piece is #526). It has no screen: the About "Update now" slice (#527) calls it.

Why our own and not a community plugin: the code that can install apps must be small enough to review, and must check
the file, not just install it. The download happens in Kotlin, so the web layer's content security policy stays closed.

| Part | What |
|---|---|
| `src/lib.rs` | Registers the Kotlin plugin and forwards four commands. Turns a rejection into its `ERR_*` code. |
| `android/.../UpdateRules.kt` | The checks, as pure functions with no Android types. Tested in `UpdateRulesTest.kt`. |
| `android/.../Downloader.kt` | HTTPS download into the app's private cache, redirects checked one by one, size capped, SHA-256 as it streams. |
| `android/.../UpdateInstallPlugin.kt` | Gathers the facts from Android (package, version code, certificates), asks the rules, runs the install session. |

## Commands

Called from the web layer as `invoke('plugin:update-install|<command>', args)`. A failure rejects with the code string
alone (never a sentence); the UI maps each code to its text in `strings.ts`.

| Command | Arguments | Result |
|---|---|---|
| `download_update` | `url`, `version`, `onProgress` (a `Channel`) | `{ version, versionCode }` once the file is downloaded and every check has passed. Progress messages are `{ phase: 'downloading' \| 'verifying' \| 'ready', received, total }` (`total` is 0 when GitHub gave no length). |
| `install_update` | none | Installs the file that `download_update` verified. Checks it again, then opens Android's confirmation. Resolves when Android reports success (the app is usually closed by then) and rejects with `ERR_INSTALL_CANCELLED` if the user declines. |
| `can_install_unknown_apps` | none | `{ allowed }`: may TallyLift install apps (Android 8+: the per-app switch; Android 7: the global one). |
| `open_install_settings` | none | Opens that Android settings page for the user to switch it on. |

## What is checked, in order

1. Before anything is requested: the URL is exactly `https://github.com/Mardzy/tallylift/releases/download/v<version>/TallyLift-<version>.apk` (no other host, port, user, query, fragment, dot segment or `%`), and the asset name is that name. Codes `ERR_URL_NOT_ALLOWED`, `ERR_ASSET_NAME`.
2. The `<url>.sha256` file is fetched (at most 1 KB), then the APK. Redirects are followed by hand, at most 5, and only to HTTPS on GitHub's own hosts (a hop that stays on `github.com` must stay under this repository's `/releases/download/`) (`github.com`, `objects.githubusercontent.com`, `release-assets.githubusercontent.com`, `github-releases.githubusercontent.com`; `ERR_REDIRECT_NOT_ALLOWED`). More than 200 MB is `ERR_TOO_LARGE`; a missing or unreadable checksum is `ERR_CHECKSUM_MISSING`.
3. SHA-256 of the file equals the checksum (`ERR_HASH_MISMATCH`). The checksum sits beside the APK, so this catches a damaged download, not a tampered release. The signature is the real protection.
4. Android's own parse of the file: package is `app.tallylift` and so is the running app (`ERR_PACKAGE_MISMATCH`, `ERR_INVALID_APK`), the version code is higher than the installed one (`ERR_VERSION_NOT_NEWER`), the signing certificates (SHA-256 of each) equal the installed app's, and, in a release build, are exactly the pinned release certificate `d701811e…8d49` (`PINNED_SIGNER`, the public value in `docs/releasing.md`) (`ERR_CERT_MISMATCH`; `ERR_CERT_UNAVAILABLE` when Android gives none). A debuggable build skips the pin, so two debug builds can be tried against each other; only a developer's own key makes one. To rotate the release key, ship a build with the new `PINNED_SIGNER` first.
5. `install_update` repeats step 4, and hashes the bytes as they are copied into the install session (they must equal the verified hash), right before handing them to `PackageInstaller`, and refuses without the "Install unknown apps" switch (`ERR_NEEDS_PERMISSION`).

Any failure deletes the file, except a user's Cancel in Android's prompt, which keeps it for a retry. If Android never answers the install session, it is abandoned after 10 minutes (`ERR_INSTALL_FAILED`) so the plugin is not stuck on `ERR_BUSY`; a confirmation screen that cannot be started (Android throws) ends it at once. The screen is started from the activity; if Android silently drops a start from the background, the timeout is what frees the plugin. The cache folder is also emptied when the app starts and after a successful install.
Other codes: `ERR_DOWNLOAD_FAILED`, `ERR_OFFLINE`, `ERR_BUSY` (one operation at a time), `ERR_NOTHING_TO_INSTALL`, `ERR_INSTALL_FAILED`.

The plugin reads and logs no secret, token or training data, and sends nothing but the GET requests above (no headers
beyond Java's defaults, no cookies).

## Android versions

`minSdk` is 24 (Android 7). The install session, the checks and the confirmation prompt work there. Before Android 8
there is no per-app "Install unknown apps" switch: the check reads the global "Unknown sources" setting and the settings
button opens Android's security page. The zero-tap update ([#530](https://github.com/Mardzy/tallylift/issues/530)) needs Android 12 and is a later slice;
here the user always taps once.

## Tests

- Pure rules: JUnit tests, run in CI (`tauri.yml`, the `native builds` workflow, job `android-apk`) with
  `cd src-tauri/gen/android && ./gradlew :tauri-plugin-update-install:testDebugUnitTest` after one `pnpm android:build`
  has made the Gradle project. Each check has a test that fails when the check is removed.
- The install flow itself (Android's prompt, update in place) needs a device and a release asset: the URL pin means a
  local file cannot be used. Try it with a pre-release of this repository that holds a `TallyLift-<version>.apk` and its
  `.sha256`, signed with the same key as the installed build.
