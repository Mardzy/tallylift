# GitHub sync

TallyLift can keep its data in a GitHub repository, the same one the coach plugin commits to (for example
`training`). Decided in `docs/native/android-folder-access.md` (option C on top of A). Issue #16.

Setting it up with a private repository, step by step: [sync-setup.md](sync-setup.md).

## How it works

- **Local first.** Every read and write goes to a local copy: Tauri app storage (`<appData>/github`) on Android and
  desktop, localStorage in the browser. Logging a set never waits for the network.
- **Queue.** A write marks the file as pending, remembering the GitHub version (blob sha) it was based on. The queue is
  kept in localStorage, so it survives a restart.
- **Push in one commit.** All pending files go up in one commit through the git data API (create tree, create commit,
  fast-forward `refs/heads/<branch>` with `force: false`). Commit message: `Log 2026-12-14 (TallyLift, Android)`.
- **Pull.** One request for the branch tree; only files whose blob sha changed are downloaded. Only coach data is
  synced: `.coach.json`, `exercises.md`, `exercises.app.json`, `gym.md` and `athletes/**`.
- **When.** On start, when the app goes to the background, 10 minutes after the last change, when the device comes back
  online, and on "Sync now" on the sync screen (More, GitHub sync).

## Conflicts

If GitHub's copy of a pending file changed since this device read it (a stale sha), TallyLift merges line by line
(`lib/store/merge3.ts`): a set logged on the phone and a plan line changed by a coach chat are both kept, and lines both
sides only *added* at the same place are both kept, GitHub's first. If both sides changed the same existing lines, or the
file was created on both sides, or deleted on one and changed on the other, the file is held back, not pushed and not
overwritten, and the sync screen (`#/more/sync`) shows it with **Keep mine** and **Keep GitHub's**, and More counts it.
"Keep GitHub's" sets this device's copy aside in `.tallylift/conflicts/` (local only, never synced) and the sync screen
lists it with **Put back** and **Delete**.
"Keep mine" needs no copy: GitHub's version stays in the repo's history.

If someone pushes between TallyLift's commit and its branch update, GitHub refuses the update (not a fast-forward) and
TallyLift retries from the new head, up to three times. Any other error from that call is reported as it is.

## Checks on coach data (from the storage deep dive)

`lib/store/sync-guards.ts`, applied by the sync before it accepts a merge or pushes a file:

- **No exercise counted twice.** After every merge of a day's log, the result is parsed again. If an exercise is on
  more `## Actual` lines, or has more sets, than on either side alone, or the day is `done` with nothing logged, the
  merge is not used and the file is held for the person.
- **No damaged file is pushed.** A file that is empty, a day whose header isn't closed, a status the coach doesn't
  read, an `## Actual` line with a set that can't be read (the usual sign of a file cut short), or JSON that doesn't
  parse is held. So is a change that removes logged sets from a `done` day. Holding shows the reason on the sync screen;
  **Keep mine** pushes that exact text anyway, **Keep GitHub's** sets this device's copy aside.
- **A day started on both sides is combined by structure**, not by asking. A day the app created with no sets gives
  way to GitHub's file (the app's copy is set aside). Sets logged here go into the `## Actual` of a plan written on
  GitHub, and the day becomes `done`. Only when both have sets (or this copy has cardio or notes that GitHub's lacks)
  does the person pick. Activities on both sides that differ always ask, so neither side's lines are dropped, and a
  plan here is not replaced by a cardio-only day from GitHub.

Still open from the deep dive: when `program.md` conflicts after a split switch, save GitHub's version into `splits/`
automatically; atomic writes on Android (temp file, then rename).

## Nothing is overwritten that the sync can't account for

- Every local write bumps a per-file generation, and the app's writes and the sync's own overwrites of a file run one
  at a time. The sync notes a file's generation before a network call and only overwrites the file, or takes it off the
  queue, if nothing was written to it meanwhile. A set logged during a pull or a push stays queued and is merged next time.
- Queue and conflict changes are applied to the current state, never to a snapshot taken before a network call.
- A pull only overwrites a local file whose content is exactly the GitHub version it last synced. A local file that
  differs and isn't in the queue (for example after the sync state was lost) becomes a conflict.
- The local copy and queue are kept per repository and branch. **Disconnect** removes only the token; connecting the
  same repository again picks up the queue and pushes it.

Known limit: the store reads a file and then writes it (`appendSet`). If a pull replaces the file in the instant between
the two, the write is based on the older text and GitHub's newer change to that file is replaced on the next push. It
stays in the repo's history. The data silo's re-read before write (PR #17) keeps that window to one read.
## Token

A fine-grained personal access token that can reach the repository, with **Contents: Read and write**
(<https://github.com/settings/personal-access-tokens/new>; GitHub's [guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)). Limiting it to that one repository is recommended; "All repositories" works too. Classic tokens (`ghp_…`, which reach every repository the
account owns) are refused. On connect, TallyLift checks the repository and branch exist and proves the token can write
by creating an empty blob (`POST /git/blobs`; it needs Contents: write and isn't referenced by any commit), since the
repo's `permissions` field describes the account, not the token. The token is kept in the secret store (Android Keystore, macOS Keychain, Windows Credential Manager, Linux Secret Service; see [Secret storage](native/secret-storage.md)), never in the data folder. An older token in localStorage is moved there on first launch and removed. In the browser build (dev and tests only) the store is localStorage, which any script on the page's origin can read.

On Android, a sync started when the app goes to the background may be suspended before the commit lands; it then
runs again on the next start. Checked by step 4 of the device test in #16.

## Files

| File | What |
|---|---|
| `lib/store/github-api.ts` | The REST calls (`RepoApi`), with `fetch` injected |
| `lib/store/synced-fs.ts` | The `DataFs` with the queue, pull, push and conflicts |
| `lib/store/merge3.ts` | Line-based three-way merge |
| `lib/store/git-sha.ts` | Git blob sha and base64 helpers |
| `src/data/github-sync.ts` | Config, local copy and sync schedule in the app |
| `src/features/sync/` | The sync screen at `#/more/sync` and the welcome screen form; Settings has one row that opens the screen |
| `test/github-sync.test.ts`, `test/merge3.test.ts`, `e2e/github-sync.spec.ts` | Tests against an in-memory GitHub |
