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

The token is the password TallyLift uses to read and write your repository. TallyLift needs a fine-grained token that can reach the repository and has **Contents: Read and write**. Limiting it to that one repository is recommended, not required. GitHub's own steps are in [Creating a fine-grained personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token).

1. On github.com, click your profile picture, then **Settings**.
2. In the left sidebar, click **Developer settings**, then **Personal access tokens**, then **Fine-grained tokens**.
   (Direct link: <https://github.com/settings/personal-access-tokens/new>.)
3. Click **Generate new token**.
4. **Token name:** for example `TallyLift sync`.
5. **Expiration:** choose one. GitHub offers 7, 30, 60 and 90 days, **Custom** (up to a year) and no expiration; an
   organization may cap it. 90 days, or Custom up to a year, is a good choice (see
   [When the token expires](#when-the-token-expires)). A token that never expires is a standing risk if the phone is
   ever lost.
6. **Resource owner:** your own account (where you made the repository).
7. **Repository access:** recommended: **Only select repositories**, then pick your repository in the **Selected
   repositories** list, so a lost token can't reach anything else. **All repositories** also works with TallyLift, but
   then the token can change every repository you own. (TallyLift only touches the one you enter in step 3.)
8. Under **Permissions**, open **Repository permissions** and set **Contents** to **Read and write**. Leave every other
   permission at **No access**. GitHub shows **Metadata: Read-only**; leave it as it is.
9. Click **Generate token**, then copy the token. It starts with `github_pat_` and GitHub shows it only once. Keep the
   page open until you have pasted it into TallyLift.

Don't use a classic token (under **Tokens (classic)**). It reaches every repository you own. TallyLift refuses any
token that starts with `ghp_`, which is how classic tokens usually look.

If the repository belongs to an organization, pick the organization as **Resource owner**. Some organizations block
fine-grained tokens or hold them until an owner approves them. A token that is still pending can't see a private
repository, so Connect says `Can't see owner/repo…`; ask an owner to approve it.

## 3. Connect in TallyLift

1. Open **More > GitHub sync**. (On the first-run screen, **Sync with GitHub** opens the same form.)
2. **Repository:** `your-username/training`, or paste the repository's github.com address.
3. **Branch:** `main`.
4. **Token:** paste the token.
5. Tap **Connect**.

TallyLift checks that it can see the repository and the branch, and that the token can write (it creates an empty
object on GitHub that no commit refers to; nothing visible changes). It also reads from GitHub whether the repository
is public. If a check fails, nothing is saved and the screen says why:

| Message | What to do |
|---|---|
| That's a classic token… | Make a fine-grained token (step 2) |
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
