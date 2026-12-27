# Releasing

How the app version is set, and how a tag becomes a GitHub Release with the signed APK and the desktop builds
([#295](https://github.com/Mardzy/tallylift/issues/295)). To install one, see [install.md](install.md).

## One version

The version is `x.y.z`, or `x.y.z-beta.N` for a testing build. It is written in `package.json`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml` and the `tallylift` entry in `src-tauri/Cargo.lock` (CI builds with `cargo --locked`). Never edit
them by hand: `pnpm version:set 0.1.1` rewrites those four lines, and `test/version.test.ts` fails if they differ.

## Channels: stable and testing builds

| Channel | Version and tag | GitHub release | Who gets it |
|---|---|---|---|
| Stable | `0.4.0` / `v0.4.0` | normal release | everyone |
| Testing (beta) | `0.4.0-beta.2` / `v0.4.0-beta.2` | marked **pre-release** | testers who opt in |

Cut `0.4.0-beta.1`, `-beta.2` and so on from `main` while you test, then tag the plain `0.4.0`. The only suffix is
`-beta.N`, N from 1 to 98. A stable release is never marked pre-release, also below 1.0.0, and its notes include every
beta since the previous stable release.

## How `versionCode` is derived

Android only updates an app to a higher `versionCode`, so the beta number has to count in it. `scripts/release-version.ts`
computes it and `release.yml` passes it to the Android build (Tauri's own formula would give a beta and its stable the same
number): `(major * 1,000,000 + minor * 1,000 + patch) * 100 + slot`, where the slot is the beta number, or 99 for stable.

| Version | `versionCode` |
|---|---|
| `0.4.0-beta.1` | 400001 |
| `0.4.0` | 400099 |
| `0.4.1-beta.1` | 400101 |
| `1.0.0` | 100000099 |

`pnpm version:set` rejects what the script cannot place: `major` above 20 (Android's limit is 2,100,000,000), `minor` or
`patch` of 1000 or more, and leading zeros.

## Change files and the changelog

Releases are made from change files, as Fluent UI does with beachball ([#818](https://github.com/Mardzy/tallylift/issues/818)).

**1. PRs add one.** Which PRs need it, how to write it and what each `type` means: [change/README.md](../change/README.md).

**2. You start the release PR.** Change files pile up on `main` and nothing releases on its own. When you want a release, run
*release pr* (Actions > release pr > Run workflow). `.github/workflows/release-pr.yml` resets the
branch `release/next` from `main`, runs `node scripts/changes.ts release <channel>` and opens or updates the PR
`chore(release): <version>`. The script:

- picks the next version from the highest `type` (`major` > `minor` > `patch`; `none` is ignored) and writes it as
  `pnpm version:set` does;
- from a stable `0.4.0`, `minor` gives `0.5.0` (stable channel) or `0.5.0-beta.1` (beta channel). From `0.5.0-beta.N` the
  target is already chosen: the beta channel gives `-beta.N+1` (only when the notes would show something new) and the stable
  channel drops the suffix. A version has to rise: to jump higher (a `major` change during the betas of `0.5.0`) force one with
  the workflow's *version* input. A lower one is refused, except with *first release* ticked (`0.1.0` to `0.1.0-beta.1`);
- writes a section to `CHANGELOG.md` (New for `feat`, Fixes for `fix`, Faster for `perf`, Other changes for the rest),
  newest first. A beta **keeps** the change files and replaces the earlier betas' sections with a cumulative one; a stable
  release deletes them, so its section lists every change since the last stable release.

The run's *channel* input picks beta or stable. Only `stable` means stable, so a typo can never publish a stable release.
Run it again after more changes land to refresh the open PR; close the PR to cancel the release.

**3. Merging that PR releases.** `.github/workflows/release-tag.yml` sees `src-tauri/tauri.conf.json` change on `main` and
creates the tag `v<version>` on the merge commit, which starts `release.yml` (see [Cutting a release](#cutting-a-release)).
Nothing releases on an ordinary merge.

**Why a token is needed.** The `Release tags` ruleset lets only the admin role create `v*` tags, and a tag or PR made with
the built-in `GITHUB_TOKEN` never starts other workflows. So both workflows use the secret **`RELEASE_TOKEN`**: a
fine-grained personal access token made by Paul (repository `Mardzy/tallylift`; Contents and Pull requests: Read and write)
in Settings > Secrets and variables > Actions. Without it, *release pr* still makes the PR but no checks start on it (close
and reopen it), and *release tag* only prints the `git tag` command to run by hand. It can create tags, so keep its lifetime
short.

The GitHub Release notes and the app's *What's new* (More > About) both come from `CHANGELOG.md`.

## Local signed Android build

The release build is signed with a keystore that is never committed. Provide it through environment variables:

```sh
export ANDROID_KEYSTORE_PATH=/path/to/tallylift-release.jks
export ANDROID_KEYSTORE_PASSWORD=...
export ANDROID_KEY_ALIAS=...
export ANDROID_KEY_PASSWORD=...
pnpm android:build
```

or put `storeFile`, `storePassword`, `keyAlias` and `keyPassword` in `src-tauri/gen/android/keystore.properties`
(git-ignored; `storeFile` must be an **absolute path**, Gradle would otherwise resolve it relative to `app/`). Without them
the build fails at once (`scripts/check-android-signing.ts`, before the Rust build); it never produces an unsigned or
debug-signed APK. The APK is `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`
(the release workflow builds arm64 only and finds it with `scripts/find-apk.ts`).

`versionName` comes from the app version. For `versionCode` see [above](#how-versioncode-is-derived). Permissions, `minSdk`
and backup rules are in the manifest and Gradle files under `src-tauri/gen/android/`. `allowBackup` stays off so the GitHub
token never travels to another device.

## App size

Release builds are small on purpose. Settings that do it: the web bundle is minified by Vite; Rust builds with `[profile.release]` in
`src-tauri/Cargo.toml` (`opt-level = "s"`, `lto`, `codegen-units = 1`, `panic = "abort"`, `strip`, the [Tauri size guide](https://v2.tauri.app/concept/size/)'s
stable-toolchain list); Android has R8 on. The Android release is **arm64 only** (`--target aarch64`): one APK named `TallyLift-<version>.apk`, the
asset the in-app updater downloads, so it must stay one file. Almost every phone since 2017 is arm64; a 32-bit-only phone or an x86 emulator cannot install it (use
`pnpm android:build:debug` for an x86 emulator). The Mac build stays universal, because Intel Macs still exist and the updater serves one tarball.

## Cutting a release

Merging the release PR does all of this. By hand, for a one-off:

1. `pnpm version:set <x.y.z>` or `<x.y.z-beta.N>`, higher than the last release. Open a PR with a `none` change file;
   `package.json` is protected, so Paul merges it.
2. Merging it makes `release-tag.yml` create the tag. Only if it did not (no `RELEASE_TOKEN`), tag the merge commit on
   `main` yourself: `git tag v0.1.1 && git push origin v0.1.1`.

`.github/workflows/release.yml` then runs on the tag. It checks that the commit is on `main` and the tag equals `version` in
`tauri.conf.json`, runs lint, typecheck and unit tests, builds the signed arm64 APK and creates the GitHub Release (a
`-beta.N` version as a **pre-release**) with `TallyLift-<version>.apk`, its `.sha256` and `THIRD-PARTY-NOTICES.md`. The
Mac, Windows and Linux jobs then add their files to that release (sections below).

The names are exact: the in-app updater (More > About) and Obtainium read them, and the updater refuses an APK not named
`TallyLift-<version>.apk` for that tag. Never rename or replace an asset on a published release.

A wrong tag is fixed by deleting the release and the tag (`gh release delete v0.1.1 --cleanup-tag`), fixing, and tagging
again. Never reuse a version number that someone may have installed: `versionCode` has to rise.

### Release notes

The notes are that version's `CHANGELOG.md` section. A tag with no section gets notes GitHub generates from the merged PRs,
grouped by label as set in `.github/release.yml`:

| Section | Labels |
|---|---|
| New | `kind/feature` |
| Fixes | `kind/bug` |
| Accessibility | `accessibility` |
| Docs | `kind/docs` |
| Updates | `dependencies` |
| Other changes | any PR not in a section above |

A PR is listed once, in the first section whose label it carries. `do-not-merge/hold` and `automation/update-screenshots`
leave it out. Preview without creating anything:

```sh
gh api repos/Mardzy/tallylift/releases/generate-notes -f tag_name=v0.1.1 -f target_commitish=main --jq .body
```

### Dry run

Actions > release > Run workflow builds every platform and uploads workflow artifacts (`TallyLift-<version>-dry-run` for
the APK, `-mac-dry-run`, `-windows-dry-run` and `-linux-dry-run`), kept 1 day. It publishes nothing and needs no tag. The
**Dry run** box is ticked by default, and a branch can only ever be a dry run. The APK is really signed, so anyone who can
read the repository can download it that day: delete the artifact once you have installed it.

To publish by hand, choose the `v*` tag in *Use workflow from* and untick the box. A manual publish does not make
`latest.json`: run the *update feed* workflow with the tag afterwards (see [Mac updates](#mac-updates)).

### Secrets and the `release` environment

Secrets live in the GitHub environment `release` (Settings > Environments), made by Paul:

| Secret | Used by |
|---|---|
| `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` ([#300](https://github.com/Mardzy/tallylift/issues/300)) | the Android job, which stops and names a missing one |
| `TAURI_SIGNING_PRIVATE_KEY`, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (may be empty) ([#516](https://github.com/Mardzy/tallylift/issues/516)) | the Mac, Windows and Linux jobs, to sign update files |

No Apple secret is read. The environment's deployment rule must allow the `v*` tag pattern, and also `main` to dry-run
from there. The verify job (lint, typecheck, tests) has no secrets and read access only.

A required reviewer on the environment is optional (the branch and tag rules and the `Release tags` ruleset are the guards
that matter). With one, approve in the Actions run: the Android job first, then the desktop jobs once the APK is already
public.

### The signing certificate pin

The build fails unless the APK is signed by exactly one certificate, with SHA-256
`D7:01:81:1E:6E:4F:19:76:EA:A7:1E:C1:81:F9:A0:67:B0:30:27:4E:02:93:D6:10:40:35:5C:26:06:66:8D:49`. That value is public.
To rotate the key, set `ANDROID_CERT_SHA256` as a repository or environment variable (Settings > Secrets and variables >
Actions > Variables), or change the default in `release.yml`.

The in-app **Update now** button (More > About) installs only an APK signed by the pinned certificate
(`PINNED_SIGNER` in `src-tauri/plugins/update-install`). So rotate in two steps: first release a build whose
`PINNED_SIGNER` is the new certificate, signed with the old key, and let people update to it; only then sign releases with
the new key. An installed app that still pins the old key refuses a release signed with the new one, and Android refuses it too when
it is installed by hand over the old app (different signer). The About screen says so ("signed with a different key");
those users have to uninstall first, which removes the app's data unless it is synced to GitHub.

## The Mac dmg

The `macos` job builds one universal (Apple silicon and Intel) app, signs it **ad hoc**
([Tauri's page](https://v2.tauri.app/distribute/sign/macos/#ad-hoc-signing)) and uploads
`TallyLift-<version>-universal.dmg` and its `.sha256`, plus the updater's `-universal.app.tar.gz` and `.sig`. If it fails or
GitHub cancels it, the release has no dmg: re-run only that job (the upload uses `--clobber`).

It is **not** signed with a Developer ID and **not** notarized: that needs the paid Apple Developer Program, and
[#515](https://github.com/Mardzy/tallylift/issues/515) decided not to enrol while the Mac app has very few users. So macOS
blocks a downloaded dmg until the user allows it: [install.md](install.md#install-a-mac-dmg-by-hand).

The job checks the signature and both architectures. To check again on a Mac:

```sh
hdiutil attach TallyLift-<version>-universal.dmg
codesign --verify --deep --strict -vv /Volumes/TallyLift/TallyLift.app
codesign -dv /Volumes/TallyLift/TallyLift.app 2>&1 | grep Signature   # Signature=adhoc
lipo -archs /Volumes/TallyLift/TallyLift.app/Contents/MacOS/*   # x86_64 arm64
shasum -a 256 -c TallyLift-<version>-universal.dmg.sha256
```

`spctl` says "rejected" for a downloaded dmg, which is expected without notarization.

**If Mac users appear:** enrol, create a Developer ID Application certificate and notarize. The job did this before #515
(see the git history of `release.yml`). There is no entitlements file, because the app is not sandboxed; if something is
blocked, add `src-tauri/entitlements.plist` and `bundle.macOS.entitlements`. Apple formally allows only digits and dots in
`CFBundleShortVersionString`, so check the `-beta.N` suffix before notarizing a beta.

## Mac updates

Despite the name, this covers every desktop system. The Mac app, the Windows app and the Linux AppImage update themselves
with Tauri's updater ([#518](https://github.com/Mardzy/tallylift/issues/518),
[#718](https://github.com/Mardzy/tallylift/issues/718)); Android has its own updater and Obtainium. The config is in
`src-tauri/tauri.macos.conf.json`, `tauri.windows.conf.json` and `tauri.linux.conf.json`. All three hold the same public key
(`test/updater-manifest.test.ts` and `scripts/updater-manifest.ts` fail when they differ) and the same endpoint, and one
`latest.json` serves them all.

| System | `latest.json` key | Update file (with a `.sig`) | How it installs |
|---|---|---|---|
| macOS | `darwin-aarch64`, `darwin-x86_64` | `TallyLift-<version>-universal.app.tar.gz` | replaces the app, restarts |
| Windows | `windows-x86_64` | `TallyLift-<version>-x64-setup.exe` | installer in **passive** mode (progress bar, no questions), restarts |
| Linux AppImage | `linux-x86_64` | `TallyLift-<version>-x86_64.AppImage` | swaps the file in place, restarts |
| Linux `.deb` / `.rpm` | none | none | cannot self-update: shows **Open release page** (`can_self_update` in `lib.rs`) |

Nothing downloads until the user taps (when the app checks: [install.md](install.md#check-for-updates)). An update whose
signature does not verify is not installed.

**Publishing `latest.json`.** `.github/workflows/updater-manifest.yml` runs after a successful release workflow of a stable
tag (betas make no manifest and are installed by hand) and uploads it to a rolling pre-release tagged `updater`, so it is
never tied to the newest release. To redo it: Actions > update feed > Run workflow, with the tag. It never moves to an older
version. Without the Mac `.sig` it publishes nothing; a missing Windows or Linux file only drops that platform, with a
warning. Obtainium may list the `updater` release, which has no APK to install.

**The key** ([#516](https://github.com/Mardzy/tallylift/issues/516)) was made with `pnpm tauri signer generate`. Keep two
backups of the private key and password: lose them and installed apps can never update on their own.

**How to verify.** Install release N, tag N+1, wait for both workflows, then in About tap **Check for updates** and
**Install and restart**: the app restarts on N+1 with the data folder untouched. A `.deb` install shows
**Open release page** instead.

## The Windows installer

The `windows` job ([#714](https://github.com/Mardzy/tallylift/issues/714)) builds an **unsigned**, per-user NSIS installer
for x64 (`src-tauri/tauri.windows.conf.json`) and uploads `TallyLift-<version>-x64-setup.exe`, its `.sha256` and the
updater `.sig`. Without the updater key it still ships the installer, with a warning and no self-update.

The job is `continue-on-error`, so a failure leaves the run green and is easy to miss: check the job list after each tag and
re-run only the failed job.

When WebView2 is missing, the installer downloads it (`embedBootstrapper`); bundling it would add about 130 MB. Arm64
Windows and an MSI are out of scope. What users see on first run: [install.md](install.md#install-on-windows).

### Code signing on Windows

The installer is unsigned because a certificate costs money every year and this is a free project, so users see a
SmartScreen warning. These are the ways to change that later. **None is chosen**; this list only records them:

- **SignPath Foundation**: free code signing for open-source projects, but you have to apply and be accepted, and signing
  then runs through their service from the release workflow.
- **Azure Trusted Signing**: a paid Microsoft service with a monthly fee.
- **A normal certificate** from a certificate authority: paid every year. OV certificates still show SmartScreen warnings
  at first until the app builds a reputation; EV certificates are the most expensive and are treated better.
- **A package manager** (winget or Scoop): a manifest pointing at the release installer. Installing through them avoids the
  browser download prompt. Planned as a follow-up, not built; winget's own review and Scoop's bucket rules would apply.

Check each option's current price and rules before relying on this list; they change.

## The Linux packages

The `linux` job (`ubuntu-22.04`, the oldest GitHub offers, so the AppImage runs on older distros,
[#715](https://github.com/Mardzy/tallylift/issues/715)) builds `TallyLift-<version>-x86_64.AppImage`, `-amd64.deb` and
`-x86_64.rpm` (`src-tauri/tauri.linux.conf.json`), each with a `.sha256`, and the AppImage's updater `.sig`. It follows the
Windows job's rules for the updater key and `continue-on-error`. Installing: [install.md](install.md#install-on-linux).

Both desktop jobs end with a launch check, which catches a crash at startup only ([ci.md](ci.md#checks)). The hand-run list
is [desktop-smoke.md](native/desktop-smoke.md); what has been checked so far is in [desktop-audit.md](native/desktop-audit.md).
