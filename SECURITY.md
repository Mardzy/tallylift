# Security policy

## Report a vulnerability

Please report security problems privately, not in a public issue.

Use **Report a vulnerability** on the repository's [Security tab](https://github.com/Mardzy/tallylift/security/advisories/new). This opens a private report that only the maintainers can read. Please include what you found, the version of the app (More > About), the steps to reproduce it, and what an attacker could do with it.

Do not post tokens, keys or personal data in a public issue or pull request. If you find a leaked GitHub token or Anthropic key, revoke it at GitHub or Anthropic first.

TallyLift is a free, open-source project with no account, no server and no support team. Reports are handled on a best-effort basis; there is no fixed response time.

## Supported versions

TallyLift is in alpha. Only the latest [release](https://github.com/Mardzy/tallylift/releases) gets security fixes. If you are on an older build, update first (More > About > Check for updates).

## What the app holds

This matches the privacy text in the app (More > About):

- Your training data (workouts, splits, bodyweight, measurements, profile) is plain files on your device, or in the GitHub repository you choose if you turn on GitHub sync. TallyLift has no server of its own, and no analytics or tracking.
- A GitHub token (for sync) and an Anthropic key (for the AI coach) are kept in the Android Keystore, or the macOS Keychain on a Mac, never in your training files, export or sync repository.
- Today the app's web code talks only to `api.github.com` (sync and update check) and `api.anthropic.com` (AI coach, only with your own key), and its content security policy allows no other hosts. When the after-sync check ships (#529), the update check will also run as part of a GitHub sync (at most once a day, same host, can be turned off in Settings). On a Mac, tapping Install and restart downloads the update from GitHub's release hosts (github.com and its file servers) from native code, outside that policy, and installs it only if its signature verifies against the key built into the app; it never does this by itself. A future Android in-app update will do the same from native code; this file will be updated in the same change that ships it (wording in [docs/privacy-update-wording.md](docs/privacy-update-wording.md)).

## What counts

In scope: leaking or exposing the stored token or key, data sent anywhere other than the hosts the app is meant to call, bypassing the content security policy, and code or script injection through data the app reads (for example a synced repository).

Out of scope: problems that need a rooted device or physical access to an unlocked phone, and issues in GitHub or Anthropic themselves (report those to them).
