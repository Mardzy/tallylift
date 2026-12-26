# Releasing

How the app version is set, and how a tag becomes a signed APK on a GitHub Release
([#295](https://github.com/Mardzy/tallylift/issues/295)).

## One version

The version is one number, `x.y.z` (or `x.y.z-beta.N` for a testing build, see "Channels"), and it is written in four places: `package.json`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml`, and the `tallylift` entry in `src-tauri/Cargo.lock` (CI builds with `cargo --locked`, which
fails if the lock file disagrees with `Cargo.toml`). Never edit them by hand. Run:

```sh
pnpm version:set 0.1.1
```

It rewrites those four lines and nothing else. `pnpm test` fails (`test/version.test.ts`) if they ever differ.

## Channels: stable and testing builds

There are two channels, and the version number says which one a build is:

| Channel | Version and tag | GitHub release | Who gets it |
|---|---|---|---|
| Stable | `0.4.0` / `v0.4.0` | normal release | everyone |
| Testing (beta) | `0.4.0-beta.2` / `v0.4.0-beta.2` | marked **pre-release** | testers who opt in |

Cut `0.4.0-beta.1`, `-beta.2`, and so on from `main` while you test; when a beta is good, bump to the plain `0.4.0` and
tag that. The only suffix is `-beta.N` with N from 1 to 98. A stable release is never marked pre-release, also not
below 1.0.0. The notes of a stable release run from the previous stable release, so they include the changes of every beta in between.

The reason for the numbers is Android. An installed app only updates to a build whose `versionCode` is higher, so the
beta number has to count in `versionCode` too.

## How `versionCode` is derived

`scripts/release-version.ts` computes it, and `release.yml` passes it to the Android build (Tauri's own formula would
give a beta and its stable the same number): `(major * 1,000,000 + minor * 1,000 + patch) * 100 + slot`, where the slot
is the beta number, or 99 for a stable release.

| Version | `versionCode` |
|---|---|
| `0.1.0` | 100099 |
| `0.4.0-beta.1` | 400001 |
| `0.4.0-beta.2` | 400002 |
| `0.4.0` | 400099 |
| `0.4.1-beta.1` | 400101 |
| `1.0.0` | 100000099 |

Every beta of `0.4.0` is below `0.4.0`, which is below every beta of `0.4.1`. Android allows at most 2,100,000,000, so
the major version stays at 20 or below (`pnpm version:set` rejects a larger one). `minor` and `patch` must stay below 1000, and no part may
have a leading zero. `pnpm version:set` rejects what the script cannot place.

## Bumping

(Normally the release PR does this: see "Change files and the changelog".)

1. `pnpm version:set <x.y.z>` (or `<x.y.z-beta.N>`) with a version higher than the last release.
2. `git diff` shows four files, one line each. Add a change file (`pnpm run change --type none --message "chore: ..."`).
3. Commit, and open the PR. `package.json` is protected, so Paul merges it.

## Change files and the changelog

Releases are made from change files, the way Fluent UI does it with beachball ([#818](https://github.com/Mardzy/tallylift/issues/818)).

**1. A PR adds a change file.** Every PR that changes code, CI or docs does; CI fails without it ([change/README.md](../change/README.md)). `pnpm run change --type patch --message "fix: Stopped the rest timer jumping"` writes `change/tallylift-<uuid>.json`
(format and rules: [change/README.md](../change/README.md)). `type` is `patch`, `minor`, `major` or `none` (nothing a user sees); the comment is
`<type>: <sentence for the person using the app>` with a Conventional Commits type (`feat`, `fix`, `perf`, ...). Branches use the same types
([CONTRIBUTING.md](../CONTRIBUTING.md#branch-names)). `pnpm test` fails on a malformed file.

**2. The release PR maintains itself.** When a change file lands on `main`, `.github/workflows/release-pr.yml` resets the branch `release/next`
from `main`, runs `node scripts/changes.ts release <channel>` and opens or updates the PR `chore(release): <version>`. The script:

- takes the highest `type` (`major` > `minor` > `patch`; `none` is ignored) to pick the next version, then writes the version the way `pnpm version:set` does, so the four
  version files and the `versionCode` rules stay as described above;
- from a stable `0.4.0`, `minor` gives `0.5.0` (stable channel) or `0.5.0-beta.1` (beta channel). From `0.5.0-beta.N` the target is already chosen:
  the beta channel gives `-beta.N+1` (only when users would see something new in the notes) and the stable channel drops the suffix (`0.5.0`). A version has to rise: to jump higher (a `major` change during the betas of `0.5.0`) force one with the workflow's *version* input; a lower one is refused, except with *first release* ticked (the very first release, `0.1.0` to `0.1.0-beta.1`);
- writes a section to `CHANGELOG.md` (New for `feat`, Fixes for `fix`, Faster for `perf`, Other changes for the rest), newest first. A testing
  build **keeps** the change files and replaces the earlier betas' sections with a cumulative one; a stable release uses the files up (deletes them),
  so its section lists every change since the last stable release.

The channel is the repository variable `RELEASE_CHANNEL`: `stable` means stable; anything else or nothing means `beta`, so a typo can never publish a stable release. Run *release pr* by hand to pick it for one run.

**3. Merging that PR releases.** `.github/workflows/release-tag.yml` sees `src-tauri/tauri.conf.json` change on `main` and creates the tag
`v<version>` on the merge commit. The tag starts `release.yml`, whose GitHub Release notes are that version's `CHANGELOG.md` section (a tag with
no section falls back to the notes GitHub generates from PR labels, see "Release notes"). Nothing releases on an ordinary merge.

**Why a token is needed.** The `Release tags` ruleset lets only the admin role create `v*` tags, and a tag or PR made with the built-in
`GITHUB_TOKEN` never starts other workflows (a GitHub rule against loops). So both workflows use the secret **`RELEASE_TOKEN`**: a fine-grained
personal access token made by Paul, repository `Mardzy/tallylift`, permissions Contents: Read and write, Pull requests: Read and write,
stored in Settings > Secrets and variables > Actions. Without it, *release pr* still makes the PR but no checks start on it (close and reopen it),
and *release tag* only prints the `git tag` command to run by hand. Rotate it like any token; it can create tags, so keep its lifetime short.

**Seen by users.** The GitHub Release notes come from `CHANGELOG.md`. The app's *What's new* (More > About > What's new, `src/features/about/whats-new`) shows the same file, bundled at build time ([#818](https://github.com/Mardzy/tallylift/issues/818)); it says so when there are no release notes yet.

## Bumping by hand

The old way still works for a one-off: `pnpm version:set <x.y.z>`, a PR with a `none` change file, and the tag as under "Cutting a release". Prefer the release PR.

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
(git-ignored; `storeFile` must be an **absolute path**, Gradle would otherwise resolve it relative to `app/`). Without them `pnpm android:build` **fails** at once (`scripts/check-android-signing.ts`, before the Rust build) with "Release signing is not configured"; it never produces an
unsigned or debug-signed APK. The APK is `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release.apk`. (The release workflow builds arm64 only, `--target aarch64`, and does not hard-code the path: `scripts/find-apk.ts` finds the one `*-release.apk` and copies it to `TallyLift-<version>.apk`.)

`versionName` and `versionCode` come from the app version (set it with `pnpm version:set x.y.z`, which keeps `package.json`, `tauri.conf.json` and `Cargo.toml` in step, see "One version" above; `versionCode` = major × 1,000,000 +
minor × 1,000 + patch), so a newer version always installs over an older one. Permissions: only `INTERNET`. `minSdk` is 24. `allowBackup` is off: the app keeps no data worth cloud-restoring (the training data folder is the user's own, the GitHub token must not travel to another device).

## App size

Release builds are small on purpose. Settings that do it: the web bundle is minified by Vite; Rust builds with `[profile.release]` in
`src-tauri/Cargo.toml` (`opt-level = "s"`, `lto`, `codegen-units = 1`, `panic = "abort"`, `strip`, the [Tauri size guide](https://v2.tauri.app/concept/size/)'s
stable-toolchain list); Android has R8 on. The Android release is **arm64 only** (`--target aarch64`): one APK named `TallyLift-<version>.apk`, the
asset the in-app updater downloads, so it must stay one file. Almost every phone since 2017 is arm64; a 32-bit-only phone or an x86 emulator cannot install it (use
`pnpm android:build:debug` for an x86 emulator). The Mac build stays universal, because Intel Macs still exist and the updater serves one tarball.

## Cutting a release

1. Bump: `pnpm version:set <x.y.z>` or `<x.y.z-beta.N>`, open the PR, Paul merges it (see above).
2. On `main`, tag the merge commit and push the tag:

   ```sh
   git tag v0.1.1 && git push origin v0.1.1
   ```

3. `.github/workflows/release.yml` runs. It checks the tagged commit is on `main` and the tag equals `version` in `tauri.conf.json` (it fails with the
   two values if not), runs lint, typecheck and unit tests, builds a release-signed arm64 APK, and creates the
   GitHub Release with generated notes. A `-beta.N` version is marked **pre-release**; a plain version is not.
4. When the Android build has published the release, the `macos` job adds `TallyLift-<version>-universal.dmg`,
   `.app.tar.gz` and their signature and checksum files (see "The Mac dmg" below).
5. The release carries `TallyLift-<version>.apk` and `TallyLift-<version>.apk.sha256`, plus `THIRD-PARTY-NOTICES.md` from the tagged commit. Obtainium and the in-app update
   (planned, [#526](https://github.com/Mardzy/tallylift/issues/526)) read that release. The names are exact: the updater
   refuses an asset whose name is not `TallyLift-<version>.apk` for that tag's version, and reads the checksum from the
   `.sha256` asset next to it. Never rename or replace an asset on a published release. Check the download with `sha256sum -c TallyLift-<version>.apk.sha256`.

If the `release` environment has a required reviewer, the build job waits for their approval in the Actions run
(a dry run waits too). Approve it there. The reviewer is optional: the environment's branch and tag rules (`main`, `v*`)
and the `Release tags` ruleset are the guards that matter.

A wrong tag is fixed by deleting the release and the tag (`gh release delete v0.1.1 --cleanup-tag`), fixing, and
tagging again. Never reuse a version number that someone may have installed: `versionCode` has to rise.

### Release notes

The release notes are generated by GitHub from the merged PR titles since the last release, grouped by label as set in
`.github/release.yml`:

| Section | Labels |
|---|---|
| New | `kind/feature` |
| Fixes | `kind/bug` |
| Accessibility | `accessibility` |
| Docs | `kind/docs` |
| Updates | `dependencies` |
| Other changes | any PR not in a section above |

A PR labelled `do-not-merge/hold` or `automation/update-screenshots` is left out of the notes altogether, whatever its other labels. The `automation/agent-pr` label is not excluded: agent PRs carry it, so excluding it would hide almost every change.
A PR is listed once, in the first section whose label it carries, so label a PR before the release if you want it
under a specific heading.

Preview the notes for a tag before cutting it (nothing is created):

```sh
gh api repos/Mardzy/tallylift/releases/generate-notes -f tag_name=v0.1.1 -f target_commitish=main --jq .body
```

### Dry run

Actions > release > Run workflow builds and signs the same APK and uploads it as a workflow artifact
(`TallyLift-<version>-dry-run`, kept 1 day). The **Dry run** box is ticked by default; a branch can only ever be a dry run. To publish by hand, choose the `v*` tag in *Use workflow from* and untick it (a tag push already does this). A manual publish does not make `latest.json`: run the *update feed* workflow with the tag afterwards (see "Mac updates"). It is a real signed APK, so anyone who can read the repository can
download it during that day; delete the artifact from the run page when you have installed it. It publishes nothing and needs no tag. Do this before the first tag, and
install the artifact on a phone.

The first dry run of a `-beta.N` version (set it with `pnpm version:set 0.4.0-beta.1` on a branch) must also confirm on the Mac artifact that the app still builds, signs ad hoc and passes `codesign --verify`: the app's `CFBundleShortVersionString` carries the `-beta.N` suffix, which Apple only formally allows as digits and dots (it matters for notarization if that is ever added).

### Secrets and the `release` environment

The job reads four secrets from the GitHub environment `release` (Settings > Environments), made by Paul in
[#300](https://github.com/Mardzy/tallylift/issues/300): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. If one is missing the build stops at once and names it; it never falls
back to an unsigned or debug-signed APK.

The environment's deployment branches and tags rule must allow the `v*` tag pattern, and also `main` if you want to
run the dry run from there. Only the `build and publish` job uses the environment and has `contents: write`; lint,
typecheck and tests run in a separate job with read access only.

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

The `macos` job (runner `macos-15`) builds one universal (Apple silicon and Intel) app and signs it **ad hoc**
(`APPLE_SIGNING_IDENTITY=-`, see [Tauri's macOS signing page](https://v2.tauri.app/distribute/sign/macos/#ad-hoc-signing)).
It is **not** signed with a Developer ID and **not** notarized: that needs the paid Apple Developer Program, and
[#515](https://github.com/Mardzy/tallylift/issues/515) decided not to enrol while the Mac app is mostly for development with
very few users. The job wraps the app in a dmg and uploads `TallyLift-<version>-universal.dmg` plus its `.sha256`, and the
updater tarball `TallyLift-<version>-universal.app.tar.gz` plus its `.sig` (signed with our own updater key). On a tag run
it adds them to the release the Android job made (so it starts only after that job succeeds). A dry run builds it on its
own and uploads it as the artifact `TallyLift-<version>-mac-dry-run`, kept 1 day, and publishes nothing.

> **Status: written but never run.** (The install steps for users are in [Install on Linux](install.md#install-on-linux).) Expect to fix small things on the first dry run. The job needs no Apple secrets; it
> stops at once when `TAURI_SIGNING_PRIVATE_KEY` is missing.

**What users see.** An ad-hoc signature lets the app run on Apple silicon, but macOS Gatekeeper still blocks a downloaded
dmg or app ("cannot be opened because the developer cannot be verified"). On macOS 15 (Sequoia) and later, right-click > **Open**
no longer gets past the block, so users open the app once, let it be blocked, then go to System Settings > Privacy &
Security and choose **Open Anyway**; or they clear the flag in a terminal:
`xattr -dr com.apple.quarantine /Applications/TallyLift.app`. [install.md](install.md#install-on-a-mac-with-homebrew) says the same.
Copies installed through the in-app updater are not quarantined, so updates need none of this. An ad-hoc signature is
different on every build, so macOS may ask once for Keychain access (the app keeps the GitHub token and Anthropic key
there) after each update. Check that on the first dry run.

### Secrets (environment `release`)

The Mac job reads only `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (may be empty if the key has
none), for the in-app updater (#516, #518): they sign the tarball the updater downloads. The Android job and the verify
job never see them. No Apple secret is read.

### If Mac users appear: Developer ID and notarization

To get a frictionless double-click install, enrol in the Apple Developer Program, create a Developer ID Application
certificate and notarize. The previous version of this job did that (see the git history of `release.yml` before #515's
decision): import a `.p12` from `APPLE_CERTIFICATE` and `APPLE_CERTIFICATE_PASSWORD` into a temporary keychain, sign with
`APPLE_SIGNING_IDENTITY`, notarize with `xcrun notarytool` (`APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID` or the App
Store Connect API key trio), staple, and re-make the updater tarball from the stapled app.

### How to verify a dmg

The job checks the signature and that the binary holds both architectures; run the same on a Mac to confirm:

```sh
hdiutil attach TallyLift-<version>-universal.dmg
codesign --verify --deep --strict -vv /Volumes/TallyLift/TallyLift.app
codesign -dv /Volumes/TallyLift/TallyLift.app 2>&1 | grep Signature   # Signature=adhoc
lipo -archs /Volumes/TallyLift/TallyLift.app/Contents/MacOS/*   # x86_64 arm64
shasum -a 256 -c TallyLift-<version>-universal.dmg.sha256
```

`spctl` will say "rejected" for a downloaded dmg: that is expected without notarization (see What users see above).

### Approvals and re-runs

The `macos` job uses the `release` environment too. With a required reviewer, a tag run asks for approval twice: once for
the Android job and once for the Mac job, which arrives after the APK is already public. If the Mac job fails after the
release exists, the release has an APK but no dmg: re-run only the failed job (the upload uses `--clobber`).

### Not covered yet

No entitlements file: the app is not sandboxed and the system web view needs none. If the
first run shows a crash or a blocked feature, add `src-tauri/entitlements.plist` and `bundle.macOS.entitlements`. The
in-app updater (#518) reads the tarball and `.sig`; the job signs them with the updater key (#516) and, on a tag run,
refuses to go on while `src-tauri/tauri.macos.conf.json` still holds the placeholder public key
`REPLACE_WITH_UPDATER_PUBLIC_KEY`. A dry run does not check that. A Homebrew cask ([#519](https://github.com/Mardzy/tallylift/issues/519)) can point at the release dmg and its
checksum once a release has one, and, once it has a postflight step, strip the quarantine flag after install (see [install.md](install.md#install-on-a-mac-with-homebrew)).

## Mac updates

The Mac app updates itself with Tauri's updater ([#518](https://github.com/Mardzy/tallylift/issues/518)). Android keeps
updating through Obtainium; the updater plugin is compiled in for the three desktop systems only (`src-tauri/Cargo.toml`, `lib.rs`)
and its config lives in `src-tauri/tauri.macos.conf.json`, `tauri.windows.conf.json` and `tauri.linux.conf.json`, which Tauri merges
on a build for that system only, so Android and web builds never see it. All three hold the same public key (`test/updater-manifest.test.ts`
and `scripts/updater-manifest.ts` fail when they differ) and the same endpoint, and one `latest.json` serves them all.

**Windows and Linux ([#718](https://github.com/Mardzy/tallylift/issues/718)).** The same key signs the update files:

| System | `latest.json` key | Update file (with a `.sig` beside it) | How it installs |
|---|---|---|---|
| macOS | `darwin-aarch64`, `darwin-x86_64` | `TallyLift-<version>-universal.app.tar.gz` | replaces the app, restarts |
| Windows | `windows-x86_64` | `TallyLift-<version>-x64-setup.exe` | runs the installer in **passive** mode (a progress bar, no questions; per-user, so no administrator prompt), restarts |
| Linux AppImage | `linux-x86_64` | `TallyLift-<version>-x86_64.AppImage` | swaps the AppImage file in place, restarts |
| Linux `.deb` / `.rpm` | none | none | cannot self-update: the app (found by the `APPIMAGE` variable the AppImage runtime sets, `can_self_update` in `lib.rs`) shows **Open release page** instead |

The `windows` and `linux` jobs now run in the `release` environment (they need the signing key) but, unlike the Mac job, do not fail when the key or the `.sig` is missing: the installer and packages still ship (the build runs with `createUpdaterArtifacts` off and a warning), and that platform just gets no self-update. They also stay `continue-on-error`: if one fails, `updater-manifest.yml` publishes `latest.json` without that platform
(a warning names it) and the other platforms still update. The Mac signature stays required: without it nothing is published. A `-beta.N` tag makes no
manifest on any system (stable only, as on the Mac).

**How it works.** On **About > Check for updates**, when a newer release exists the desktop app shows **Install and restart**
instead of the release link. The updater (Rust, not the webview, so the CSP is unchanged) reads `latest.json`, downloads
the `.app.tar.gz`, verifies its signature against the public key in `tauri.macos.conf.json`, installs it and restarts.
It checks only when you tap; it never runs in the background. An update that fails verification is not installed.

**Where `latest.json` lives.** On a rolling pre-release tagged `updater`
(`https://github.com/Mardzy/tallylift/releases/download/updater/latest.json`), not `/releases/latest/`, so the
manifest is never the newest stable release. `.github/workflows/updater-manifest.yml` runs after
a stable `v*.*.*` release workflow succeeds (a `-beta.N` tag makes no manifest yet: Mac testing builds are installed by hand), builds `latest.json` with `scripts/updater-manifest.ts` and uploads it to that
release (`--clobber`). To redo it by hand: Actions > update feed > Run workflow, with the tag.

**What the Mac job does** (the signed Mac build, [#517](https://github.com/Mardzy/tallylift/issues/517), the `macos` job in `release.yml`):

1. Build with `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` from the `release` environment.
   `createUpdaterArtifacts` is on in `tauri.macos.conf.json`, so a Mac build **fails without that key**. Merge order:
   #516 secrets first, then this PR (or the Mac job passes them in the same PR).
2. Tauri writes `TallyLift.app.tar.gz` right after bundling. The job makes its own tarball instead: re-tar the app (`tar -czf TallyLift-<version>-universal.app.tar.gz -C <dir> TallyLift.app`)
   and sign it with `pnpm tauri signer sign -f "$KEY_FILE" -p "$TAURI_SIGNING_PRIVATE_KEY_PASSWORD" <tarball>`, which writes
   the `.sig` next to it.
3. Attach `TallyLift-<version>-universal.app.tar.gz` and `TallyLift-<version>-universal.app.tar.gz.sig` to the
   `v<version>` release, beside the dmg.

`updater-manifest.yml` runs after the whole release workflow (Mac job included) has succeeded, so the assets exist. It
fails, publishing nothing, when the `.sig` is missing or the public key is still the placeholder. It never moves
`latest.json` to an older version (a manual run for an old tag leaves it alone), and only one run happens at a time.

The `updater` release is a pre-release with no app files. It can show up as the newest pre-release in Obtainium's list
for the Android app; it has no APK, so Obtainium finds nothing to install from it.

**What Paul supplies** ([#516](https://github.com/Mardzy/tallylift/issues/516)):

1. `pnpm tauri signer generate -w ~/.tauri/tallylift-updater.key`, with a password. Back the private key and password up twice. Lose them
   and installed Macs can never update on their own.
2. Environment `release` secrets `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
3. The public key (the `.pub` file's text) in place of `REPLACE_WITH_UPDATER_PUBLIC_KEY` in `src-tauri/tauri.macos.conf.json` (protected: Paul merges).

Until the key is in, the manifest workflow refuses to publish and the Mac app finds no update, so nothing unsigned can
install. The Mac app itself is only ad-hoc signed ([#515](https://github.com/Mardzy/tallylift/issues/515)); that is separate from this key.

**How to verify.** Install release N on a Mac, tag N+1, wait for both workflows, open About and tap **Check for
updates**, then **Install and restart**. The app restarts on N+1 with the data folder untouched. Also check that the
`updater` release shows `latest.json` with `darwin-aarch64` and `darwin-x86_64` entries whose `url` ends in
`TallyLift-<version>-universal.app.tar.gz`, plus `windows-x86_64` (`-x64-setup.exe`) and `linux-x86_64` (`-x86_64.AppImage`) when those jobs succeeded. On Windows and on a Linux AppImage, install release N, tag N+1 and do the same: Windows shows a passive installer and restarts, the AppImage restarts on N+1. A `.deb` install shows **Open release page**.

## The Windows installer

The `windows` job (runner `windows-latest`, [#714](https://github.com/Mardzy/tallylift/issues/714)) builds an **unsigned** NSIS installer for x64
(`pnpm tauri build --bundles nsis`, config in `src-tauri/tauri.windows.conf.json`) and uploads `TallyLift-<version>-x64-setup.exe` and its `.sha256`. The licence notices are not uploaded again: the Android job already put `THIRD-PARTY-NOTICES.md` on the release. It runs after the Android job like the Mac job: a dry run builds it on its own
(artifact `TallyLift-<version>-windows-dry-run`, kept 1 day); a tag run adds the files to the release the Android job made. The job is `continue-on-error`: a failure here leaves the whole run green, so it does not stop the
Android or Mac job and does not block `update feed` (which publishes `latest.json` only when the whole release run succeeds). The cost is that a red Windows or Linux job
is easy to miss: check the run's job list after each tag, and re-run only the failed job (uploads use `--clobber`). It needs no secret and does not use the `release` environment.

- **Per user.** `installMode` is `currentUser`: no administrator prompt, installs under the user's AppData.
- **WebView2.** `webviewInstallMode` is `embedBootstrapper`: Windows 11 and current Windows 10 already have WebView2, and when it is missing the
  installer runs Microsoft's 1.8 MB bootstrapper, which needs internet once. The fully offline option (`offlineInstaller`) adds about 130 MB, so it was not chosen.
- **No code signing.** (Why, and the options for later: [Code signing on Windows](#code-signing-on-windows).) SmartScreen shows "Windows protected your PC" on first run: choose **More info > Run anyway**. Check the download with
  `certutil -hashfile TallyLift-<version>-x64-setup.exe SHA256` against the `.sha256` file.
- The window has a minimum size of 360x560 (`tauri.conf.json`), so it stays usable when resized on a desktop.
- Arm64 Windows and an MSI are out of scope.

### Code signing on Windows

The installer is unsigned because a certificate costs money every year and this is a free project. Users see SmartScreen's
"Windows protected your PC" and "Unknown publisher" (the user-facing steps are in [Install on Windows](install.md#install-on-windows)).
These are the ways to change that later. **None is chosen**; this list only records them:

- **SignPath Foundation**: free code signing for open-source projects, but you have to apply and be accepted, and signing
  then runs through their service from the release workflow.
- **Azure Trusted Signing**: a paid Microsoft service with a monthly fee.
- **A normal certificate** from a certificate authority: paid every year. OV certificates still show SmartScreen warnings
  at first until the app builds a reputation; EV certificates are the most expensive and are treated better.
- **A package manager** (winget or Scoop): a manifest pointing at the release installer. Installing through them avoids the
  browser download prompt. Planned as a follow-up, not built; winget's own review and Scoop's bucket rules would apply.

Check each option's current price and rules before relying on this list; they change.

## The Linux packages

The `linux` job (runner `ubuntu-22.04`, the oldest GitHub offers, so the AppImage runs on older distros,
[#715](https://github.com/Mardzy/tallylift/issues/715)) builds an AppImage, a `.deb` and an `.rpm` for x86_64 (config in
`src-tauri/tauri.linux.conf.json`; description, licence, homepage and publisher are in `tauri.conf.json`). Assets:
`TallyLift-<version>-x86_64.AppImage`, `TallyLift-<version>-amd64.deb`, `TallyLift-<version>-x86_64.rpm`, and a `.sha256` for each (the notices are already on the release). Same `continue-on-error` rule as Windows. Dry run and tag run behave as for Windows (artifact `TallyLift-<version>-linux-dry-run`).

Install: `chmod +x TallyLift-<version>-x86_64.AppImage && ./TallyLift-<version>-x86_64.AppImage`, `sudo apt install ./TallyLift-<version>-amd64.deb`, or
`sudo dnf install ./TallyLift-<version>-x86_64.rpm`. The system needs WebKitGTK 4.1 (the packages declare it; the AppImage needs it on the host).

Both desktop jobs end with a launch check (`scripts/desktop-launch-check.sh`): the built Windows program, and the Linux AppImage under `xvfb-run`, must still be running after 15 seconds. It catches a crash at startup only; the hand-run list for the rest is [`docs/native/desktop-smoke.md`](native/desktop-smoke.md), and what has been checked so far is in [`docs/native/desktop-audit.md`](native/desktop-audit.md).

> **Status: written but never run** (the updater signing and the AppImage and Windows update path included, [#718](https://github.com/Mardzy/tallylift/issues/718)). (The install steps for users are in [Install on Linux](install.md#install-on-linux).) Expect to fix small things on the first dry run (file names, rpm version with a `-beta.N` suffix).

