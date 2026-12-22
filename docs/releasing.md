# Releasing

How the app version is set and what it means. The release workflow ([#295](https://github.com/Mardzy/tallylift/issues/295))
adds its own steps below when it lands.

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
