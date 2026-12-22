# Releasing

How the app version is set, and how a tag becomes a signed APK on a GitHub Release
([#295](https://github.com/Mardzy/tallylift/issues/295)).

## One version

The version is one number, `x.y.z`, and it is written in four places: `package.json`, `src-tauri/tauri.conf.json`,
`src-tauri/Cargo.toml`, and the `tallylift` entry in `src-tauri/Cargo.lock` (CI builds with `cargo --locked`, which
fails if the lock file disagrees with `Cargo.toml`). Never edit them by hand. Run:

```sh
pnpm version:set 0.1.1
```

It rewrites those four lines and nothing else. `pnpm test` fails (`test/version.test.ts`) if they ever differ.

## The version rule

Alpha and beta releases are plain, always-rising versions: `0.1.0`, `0.1.1`, `0.1.2`, and so on. There is **no
`-alpha` or `-beta` suffix** in the app version. A build is marked **pre-release** on its GitHub release instead, and
that mark is the only thing that says it isn't final.

The reason is Android. Tauri derives the APK's `versionCode` from the version, and a suffix would break the rise: an
installed app only updates to a build whose `versionCode` is higher.

## How `versionCode` is derived

Tauri computes it as `major * 1,000,000 + minor * 1,000 + patch`:

| Version | `versionCode` |
|---|---|
| `0.1.0` | 1000 |
| `0.1.1` | 1001 |
| `0.2.0` | 2000 |
| `1.0.0` | 1000000 |

Because it is derived, there is no second number to keep in step. It only rises if the version does, so every release
needs a higher `x.y.z` than the last. `minor` and `patch` must stay below 1000 (a larger one would spill into the next
place and break the order), and no part may have a leading zero. `pnpm version:set` rejects both.

## Bumping

1. `pnpm version:set <x.y.z>` with a version higher than the last release.
2. `git diff` shows four files, one line each.
3. Commit, and open the PR. `package.json` is protected, so Paul merges it.

## Cutting a release

1. Bump: `pnpm version:set <x.y.z>`, open the PR, Paul merges it (see above).
2. On `main`, tag the merge commit and push the tag:

   ```sh
   git tag v0.1.1 && git push origin v0.1.1
   ```

3. `.github/workflows/release.yml` runs. It checks the tagged commit is on `main` and the tag equals `version` in `tauri.conf.json` (it fails with the
   two values if not), runs lint, typecheck and unit tests, builds a release-signed universal APK, and creates the
   GitHub Release with generated notes. Below `1.0.0` the release is marked **pre-release**.
4. The release carries `TallyLift-<version>.apk` and `TallyLift-<version>.apk.sha256`. Obtainium and the in-app update
   row read that release. Check the download with `sha256sum -c TallyLift-<version>.apk.sha256`.

If the `release` environment has a required reviewer, the build job waits for their approval in the Actions run
(a dry run waits too). Approve it there.

A wrong tag is fixed by deleting the release and the tag (`gh release delete v0.1.1 --cleanup-tag`), fixing, and
tagging again. Never reuse a version number that someone may have installed: `versionCode` has to rise.

### Dry run

Actions > release > Run workflow builds and signs the same APK and uploads it as a workflow artifact
(`TallyLift-<version>-dry-run`, kept 1 day). It is a real signed APK, so anyone who can read the repository can
download it during that day; delete the artifact from the run page when you have installed it. It publishes nothing and needs no tag. Do this before the first tag, and
install the artifact on a phone.

### Secrets and the `release` environment

The job reads four secrets from the GitHub environment `release` (Settings > Environments), made by Paul in
[#300](https://github.com/Mardzy/tallylift/issues/300): `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. If one is missing the build stops at once and names it; it never falls
back to an unsigned or debug-signed APK.

The environment's deployment branches and tags rule must allow the `v*` tag pattern, and also `main` if you want to
run the dry run from there. Only the `build and publish` job uses the environment and has `contents: write`; lint,
typecheck and tests run in a separate job with read access only.
