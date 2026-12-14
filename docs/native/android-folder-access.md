# Decision note: where TallyLift's files live on Android

Status: **decided 2026-12-14: C on top of A** (GitHub sync to the `training` repo, app storage as the offline copy). Silo 8, issue #10.

## The problem

On the desktop, TallyLift reads and writes a real folder you pick (the coach plugin's data folder), through Tauri's fs
plugin. On Android that does not carry over. The system picker hands back a `content://` URI from the Storage Access
Framework (SAF), not a path, and Tauri's fs plugin cannot list or join paths under it. So the welcome screen hides
"Use an existing data folder" on Android and every Android install writes to app storage.

Everything above the files goes through the `DataFs` interface in `lib/store/fs-store.ts` (`readText`, `writeText`,
`list`, `exists`, `remove`, `mkdirp`, all with paths relative to the data folder). Whichever option wins is one new
`DataFs` implementation plus a choice on the welcome screen. Nothing in the screens or parsers changes.

## Options

### A. App storage (what ships today)

Files live in the app's private directory (`appDataDir()`), written by `src/data/tauri-fs.ts`.

- **For:** already works; no extra code, permissions or plugins; fast and fully offline; nothing for Google Play to review.
- **Against:** invisible to you on the phone (only `adb run-as` on a debug build can read it); deleted on uninstall;
  no link to the `training` repo, so the coach chats and your laptop never see what you log on the phone, and the phone
  never sees the plans they write.

### B. A user-chosen folder through SAF

Add [`tauri-plugin-android-fs`](https://github.com/aiueo13/tauri-plugin-android-fs) (actively maintained, v31 as of
Nov 2026, about 100k downloads). Its `Picker` picks a directory and keeps a persistable permission for it; `AndroidFs`
reads, writes and lists by URI. We would write `src/data/android-saf-fs.ts`: a `DataFs` that walks the tree URI
segment by segment, since URIs cannot be joined like paths.

- **For:** your data is in a normal folder you can see in Files and back up; survives uninstall; works offline; no
  extra Play permissions (SAF needs none).
- **Against:** a folder on the phone is still only on the phone. To reach the laptop and the coach chats you would also
  need a sync app (Syncthing, Drive for desktop, a git client like MGit) pointed at that folder, and concurrent edits on
  two devices can overwrite each other (see [Known limits](../../lib/README.md#known-limits)). SAF calls are slower than plain file I/O and listing a
  big log folder means one call per file. It is a third-party plugin with frequent major versions, so upgrades need care.
  Roughly two to three days of work including device testing.

### C. GitHub (the `training` repo) as the store

A `DataFs` over the GitHub contents API, reading and writing `athletes/paul/...` in `mardzy/training`, the same repo the
coach plugin already commits to from your laptop and other chats. App storage stays as the offline working copy.

- **For:** one source of truth. A set logged on the phone shows up for `/coach:review` and the laptop, and a session
  planned in a chat shows up on the phone, with no extra app. The contents API rejects a write based on a stale file
  version, so two devices cannot silently overwrite each other; TallyLift would re-read and re-apply the set. Works the
  same on Android, desktop and the browser demo. History is versioned by git.
- **Against:** needs a GitHub token on the phone (a fine-grained token limited to that one repo's contents, kept in the
  OS keystore); needs network, so logging in a gym with no signal needs a local queue that pushes later (this is where
  app storage, option A, stays useful); a commit per set is noisy, so writes should batch (for example, one commit when
  an exercise is done or the app goes to the background); GitHub rate limits (5,000 requests an hour per token) are
  far above what one person logs. Roughly three to five days including the offline queue and conflict handling.

### Other cloud stores (Google Drive, Dropbox)

Same shape as C but with OAuth setup, a second copy of the data outside the repo the coach uses, and no git history.
Not worth it while the coach data already lives in GitHub.

## Recommendation (Paul chose this on 2026-12-14)

**C on top of A.** Keep app storage as the local, offline copy (it already works and needs no change) and add a GitHub
sync to the `training` repo as the source of truth. It is the only option that lets the phone and the coach chats see
the same log, which is the point of reading the coach plugin's format. Skip B unless you specifically want a
visible folder on the phone; it adds a plugin and still needs a separate sync tool to reach the laptop.

Until the GitHub store silo ships, Android stays on app storage, and the device checklist (`android-device-checklist.md`) tests
that path. The GitHub store would be its own silo (it touches `lib/store/`, settings and the welcome screen), not part
of silo 8.
