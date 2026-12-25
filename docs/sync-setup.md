# Set up GitHub sync with a private repository

GitHub sync keeps a copy of your training files in a GitHub repository, so they outlive the phone and your coach chats
can read them. This page is the step-by-step. How the sync works inside (queue, conflicts, checks) is in
[the GitHub sync reference](github-sync.md).

**Use a private repository.** The files include your profile, bodyweight and measurements, and GitHub keeps every earlier
version in the repository's history. In a public repository anyone can read all of it, and deleting something in
TallyLift does not remove it from the history. TallyLift warns you if the repository is public (see
[If the repository is public](#if-the-repository-is-public)) but lets you connect anyway, so don't.

You need a GitHub account. The whole setup takes about five minutes.

## 1. Create the private repository

Skip this if you already have a repository for your coach plugin data (for example `training`): use that one.

1. On github.com, open the **+** menu at the top right and choose **New repository**.
2. **Repository name:** anything, for example `training`.
3. Choose **Private**.
4. Tick **Add a README file**. This matters: TallyLift needs the branch to exist, and a completely empty repository has
   no branch yet. Connect then says `The repository has no branch called "main".` The README can stay; TallyLift only
   touches its own files (`.coach.json`, `exercises.md`, `exercises.app.json`, `gym.md` and `athletes/…`).
5. Click **Create repository**.

The default branch is `main`, which is what TallyLift fills in. If yours is named something else, type that name in
the **Branch** box later.

## 2. Create a fine-grained token

TallyLift logs in to GitHub with a token instead of your password. It must be a **fine-grained** token (it starts with `github_pat_`) that can reach your repository and has **Contents: Read and write**. "Read and write" is a setting of the fine-grained token, so you don't need a classic token to get write access (see [Why not a classic token](#why-not-a-classic-token)).

**Do this in a web browser on github.com**, on your phone or laptop. The GitHub app can't create tokens. On a phone, the menu is the three-line button at the top left of the page. GitHub's own guide, with pictures: [Creating a fine-grained personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token).

1. Open <https://github.com/settings/personal-access-tokens/new>. Sign in if asked. (Or: click your profile picture, **Settings**, scroll the left menu to the bottom, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.)
2. **Token name:** type `TallyLift sync`.
3. **Description:** leave it empty.
4. **Resource owner:** leave it on your own account, the one that owns the repository. (For an organization's repository, pick the organization; see the note below.)
5. **Expiration:** pick **90 days**, or **Custom** for up to a year. A token that never expires is a standing risk if the phone is ever lost. See [When the token expires](#when-the-token-expires).
6. **Repository access:** pick **Only select repositories**. A **Select repositories** drop-down appears: open it and tick your repository (for example `training`). A lost token then can't touch your other repositories. **All repositories** also works with TallyLift, but the token could then change every repository you own. Don't pick **Public repositories**: it can't write.
7. **Permissions:** scroll to **Permissions**. There is no single "read and write" checkbox; you add a permission, then set its level.
   1. Under **Repository permissions**, tap the **+** button at the top right of the box. A list called **Select repository permissions** opens, with a checkbox for each permission.
   2. Tick **Contents** (just below **Commit statuses**). You can also type `Contents` in the search box.
   3. Close the list by tapping outside it (or pressing Escape).
   4. **Contents** is now a row in the box, with a drop-down that says **Access: Read-only**. Open it and choose **Read and write**.
   5. Don't add any other permission. TallyLift needs only **Contents**. GitHub already lists **Metadata: Read-only** in the box; leave it.
8. Click **Generate token**. GitHub shows a summary. Click **Generate token** again to confirm.
9. The next page shows the token, a long text starting with `github_pat_`. Tap the copy button next to it. **GitHub shows it only once.** Keep that page open until you have pasted the token into TallyLift in the next section.

If the repository belongs to an organization, pick the organization as **Resource owner**. Some organizations block fine-grained tokens or hold them until an owner approves them. A token that is still pending can't see a private repository, so Connect says `Can't see owner/repo…`; ask an owner to approve it.

### Why not a classic token

A classic token (under **Tokens (classic)**, starting with `ghp_`) can write too, but you can't limit it to one repository: its `repo` permission covers every repository you own or can access, and an expiry is optional. If the phone is lost, all of them are exposed. A fine-grained token gives TallyLift the same read and write on just the repository you pick, and GitHub recommends it. TallyLift refuses any token that starts with `ghp_`.

## 3. Connect in TallyLift

1. On the first-run screen, tap **Sync with GitHub**. If you are past that screen, open **More > GitHub sync**: until sync is connected it shows the same connect step. The app then shows the repository's data instead of what you see now; your current files stay on the device, are not deleted and are not copied to GitHub.
2. **Repository:** type `your-username/training` (your GitHub user name, a slash, the repository name), or paste the repository's github.com address.
3. **Branch:** `main`.
4. **Token:** paste the token you copied in step 2 (long-press the field, **Paste**).
5. Tap **Connect**.

On success the form closes and the sync screen says **Everything is synced.** with a **Last synced** time (see [Check that it works](#4-check-that-it-works)). If something is wrong, a red message under the form says what, and nothing is saved.

TallyLift checks that it can see the repository and the branch, and that the token can write (it creates an empty
object on GitHub that no commit refers to; nothing visible changes). It also reads from GitHub whether the repository
is public. If a check fails, nothing is saved and the screen says why:

| Message | What to do |
|---|---|
| That's a classic token… | Make a fine-grained token (step 2); see [Why not a classic token](#why-not-a-classic-token) |
| GitHub didn't accept that token. Check it was copied in full and hasn't expired. | Copy it again from the start, or make a new one |
| Can't see owner/repo. Check the name, and that the token has access to that repository. | Fix the name, or add the repository under the token's **Repository access** |
| The repository has no branch called "main". | Tick **Add a README file** (step 1), or type the branch's real name |
| That token can read the repository but not write to it. Give it Contents: Read and write. | Edit the token's **Contents** permission to **Read and write** |
| Your GitHub account can't write to that repository. | You are a read-only collaborator; ask the owner for write access, or use your own repository |
| Can't reach GitHub. | Check your connection and try again |

Anything else shows GitHub's own message, such as `GitHub 403: …` or a `GitHub 5xx` error. A 5xx is GitHub's problem:
wait a few minutes and try again.

### If the repository is public

If the repository is public, Connect does not connect. Nothing is saved yet (no token, no repository setting), and the
form shows **This repository is public**: "Anyone can read your workouts, bodyweight and measurements, and every
earlier version. Make the repository private in its GitHub settings and connect again, or connect anyway." The button
now reads **Connect anyway**.

- To keep your data private, make the repository private in its GitHub settings (**Settings > General > Danger Zone >
  Change visibility**), then tap the button again. It may still read **Connect anyway**; once the repository is
  private it connects without any warning. Making it private does not hide what anyone has already copied
  while it was public.
- To use the public repository as it is, tap **Connect anyway**. It connects, and from then on everything you sync is
  readable by anyone.

TallyLift asks again on every new connection: **Connect anyway** is not remembered.

If you connected a public repository, or made a connected one public later, the sync screen shows the same warning
(**This repository is public**: "Anyone can read your workouts, bodyweight and measurements, and every earlier version.
Make the repository private in its GitHub settings, or disconnect."). Syncing keeps working. To stop, **Disconnect**
(see [Revoke access](#revoke-access)).

## 4. Check that it works

- The sync screen says **Everything is synced.** and a **Last synced** time, with no **This repository is public**
  warning.
- Log a set in TallyLift, then tap **Sync now** on the sync screen. On GitHub, open the repository's **Commits**: a
  commit such as `Log 2026-12-23 (TallyLift, Android)` appears, and your files are under `athletes/`.

TallyLift also syncs by itself: when it starts, when it goes to the background, ten minutes after your last change,
and when the phone comes back online. Logging a set never waits for the network.

## When the token expires

An expired token stops syncing; nothing is lost. The sync screen shows a red message with GitHub's own words (for
example `GitHub 401: Bad credentials`), and your changes stay on the phone, queued. GitHub may email you before a token
expires, but don't count on it: put the date in your calendar.

To replace it:

1. Make a new token (step 2). You can reuse the name.
2. In TallyLift, open **More > GitHub sync** and tap **Disconnect**. This removes the token and the repository setting from
   the phone. Your data on GitHub is not touched, and waiting changes stay on the phone.
3. Open **More > GitHub sync** again, enter the same repository and branch, paste the new token, and tap **Connect**.
   TallyLift picks up where it left off and pushes the waiting changes.

## Revoke access

If the phone is lost, or you no longer want sync:

1. On github.com: **Settings > Developer settings > Personal access tokens > Fine-grained tokens**, then **Delete**
   next to the token. This works at once, for any device that holds the token.
2. In TallyLift, **More > GitHub sync > Disconnect** removes the token from the phone. Do this too, so the app stops
   trying.

Deleting the token does not delete your files from the repository. To remove them, delete the files or the repository
on GitHub (the history keeps old versions until the repository itself is deleted).

## What is stored where

| What | Where |
|---|---|
| The token | The device's secret store: the Android Keystore, the macOS Keychain, Windows Credential Manager, or the Linux Secret Service. Never in your training files, the export zip, or the repository |
| Repository name and branch | On the device, in the app's own storage |
| A working copy of your files and the queue of changes waiting to sync | On the device, in the app's own storage |
| Your files | In the repository, as plain text files (markdown, plus a few small JSON files) |

More on the key storage: [Secret storage](native/secret-storage.md).
