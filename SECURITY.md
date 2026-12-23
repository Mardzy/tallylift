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
- Today the app's web code talks only to `api.github.com` (sync and update check) and `api.anthropic.com` (AI coach, only with your own key), and its content security policy allows no other hosts. The Android app also holds Android's `REQUEST_INSTALL_PACKAGES` permission, for its own update piece (`src-tauri/plugins/update-install`). That native code can download `https://github.com/Mardzy/tallylift/releases/download/v<version>/TallyLift-<version>.apk` (GitHub may redirect the download; every redirect must stay on HTTPS), outside the content security policy. It installs only a file that is package `app.tallylift`, has a higher version code than the installed app and carries the same signing certificate, and Android asks you to confirm. Nothing calls it yet: the Update now button is #527, and its privacy wording ([docs/privacy-update-wording.md](docs/privacy-update-wording.md)) ships with that button.

## What counts

In scope: leaking or exposing the stored token or key, data sent anywhere other than the hosts the app is meant to call, bypassing the content security policy, and code or script injection through data the app reads (for example a synced repository).

Out of scope: problems that need a rooted device or physical access to an unlocked phone, and issues in GitHub or Anthropic themselves (report those to them).
