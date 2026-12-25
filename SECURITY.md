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
- The app's web code talks only to `api.github.com` (sync and update check) and `api.anthropic.com` (AI coach, only with your own key), and its content security policy allows no other hosts. The update check also runs as part of a GitHub sync (at most once a day, same host, can be turned off in Settings). The in-app updates download from native code, outside that policy, and only when you tap the button, never by themselves. On a Mac, on Windows and in the Linux AppImage, Install and restart downloads from GitHub's release hosts (github.com and its file servers) and installs only if the signature verifies against the key built into the app. On Android, Update now downloads one address, `https://github.com/Mardzy/tallylift/releases/download/v<version>/TallyLift-<version>.apk` (plus its `.sha256`), and follows redirects only over HTTPS to github.com (inside this repository's release downloads) and GitHub's file servers (`objects.githubusercontent.com`, `release-assets.githubusercontent.com`, `github-releases.githubusercontent.com`). It installs only an APK for `app.tallylift` that is newer than the installed one and signed with the same certificate as the installed app (a release build also pins the release certificate). The app has Android's `REQUEST_INSTALL_PACKAGES` permission for this and uses it for nothing else. On Android 12 and newer it also holds `UPDATE_PACKAGES_WITHOUT_USER_ACTION` (a normal permission, no prompt) so Android may skip its Update prompt for TallyLift's own update; Android decides, and the permission lets nothing else install.

## What counts

In scope: leaking or exposing the stored token or key, data sent anywhere other than the hosts the app is meant to call, bypassing the content security policy, and code or script injection through data the app reads (for example a synced repository).

Out of scope: problems that need a rooted device or physical access to an unlocked phone, and issues in GitHub or Anthropic themselves (report those to them).
