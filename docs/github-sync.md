# GitHub sync

TallyLift can keep its data in a GitHub repository, the same one the coach plugin commits to (for example
`training`). Decided in `docs/native/android-folder-access.md` (option C on top of A). Issue #16.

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
  online, and on "Sync now" in Settings.

## Conflicts

If GitHub's copy of a pending file changed since this device read it (a stale sha), TallyLift merges line by line
(`lib/store/merge3.ts`): a set logged on the phone and a plan line changed by a coach chat are both kept. If both sides
changed the same lines, the file is held back, not pushed and not overwritten, and Settings shows it with
**Keep mine** and **Keep GitHub's**. If someone pushes between TallyLift's commit and its branch update, the update is
refused (not a fast-forward) and TallyLift retries from the new head, up to three times.

## Token

A fine-grained personal access token for the one repository, with **Contents: Read and write**
(<https://github.com/settings/personal-access-tokens/new>). On connect, TallyLift checks the repository exists, the
token can push, and the branch exists. The token is kept in the app's own storage on the device (localStorage in the
WebView, which is app-private on Android), never in the data folder. Moving it to the OS keystore (Android Keystore,
macOS Keychain) is a follow-up.

## Files

| File | What |
|---|---|
| `lib/store/github-api.ts` | The REST calls (`RepoApi`), with `fetch` injected |
| `lib/store/synced-fs.ts` | The `DataFs` with the queue, pull, push and conflicts |
| `lib/store/merge3.ts` | Line-based three-way merge |
| `lib/store/git-sha.ts` | Git blob sha and base64 helpers |
| `src/data/github-sync.ts` | Config, local copy and sync schedule in the app |
| `src/GitHubSetup.tsx`, `src/SyncCard.tsx` | Welcome screen form and Settings card |
| `test/github-sync.test.ts`, `test/merge3.test.ts`, `e2e/github-sync.spec.ts` | Tests against an in-memory GitHub |
