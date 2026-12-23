# Privacy wording for in-app updates

Part of [#528](https://github.com/Mardzy/tallylift/issues/528), tracker [#524](https://github.com/Mardzy/tallylift/issues/524).

The app's privacy text (`src/features/about/strings.ts`, repeated in the README and checked by `privacy-readme.test.ts`)
must be true on every build. The update features ship in slices, so the wording for each slice is kept here, approved
once, and the slice's PR pastes it in. Until a slice ships, the app and README text does not change.

**Rule:** the PR that ships a slice below changes the app text, the README Privacy section, `docs/install.md` and
`SECURITY.md` in that same PR, and its test (`privacy-readme.test.ts`) keeps README and app word for word.
A change to `connect-src` or the manifest permissions needs this file reviewed in the same PR.

| Slice | Issue | Status | Wording |
|---|---|---|---|
| Manual check (More > About) | #304, #525 | **Shipping now** | In the app today; no change |
| Check once after a GitHub sync | #529 | Planned | Section A |
| Update now (native download and install) | #526, #527 | Planned | Section B |

## A. Ships with #529 (check after a sync)

In `privacy.sections.files`, replace "or tap Check for updates, which only asks GitHub for the list of releases" with
"or tap Check for updates (see App updates below)". Add a new row after `coach`, heading **App updates**:

> **App updates.** Check for updates asks GitHub for the list of this project's releases. It is a public list: TallyLift
> sends no login and nothing from your phone, no training data, keys or tokens. If GitHub sync is on, TallyLift also asks
> once after a sync, at most once every 24 hours, at the same GitHub address that sync uses, and shows "Update available"
> in More if there is a newer version. It never checks at start-up or in the background, and without sync it never
> checks by itself. You can turn this off in More > Settings. TallyLift has no analytics. GitHub can see your IP address
> and device type, as with any web request.

The settings switch label (decided in #529): "Check for updates when syncing".

## B. Ships with #526 and #527 (Update now)

Replace the row above with this (it keeps everything in section A):

> **App updates.** Check for updates asks GitHub for the list of this project's releases. It is a public list: TallyLift
> sends no login and nothing from your phone. If GitHub sync is on, TallyLift also asks once after a sync, at most once
> every 24 hours, at the same GitHub address that sync uses, and shows "Update available" in More. You can turn this
> off in More > Settings. **Update now** downloads the new version of TallyLift from this project's releases on GitHub
> (github.com and GitHub's file servers), checks that it is the same app, newer than yours and signed with the same
> key, and hands it to Android to install. Android asks you to confirm. TallyLift only downloads when you tap Update
> now, never in the background. No training data, keys or tokens are sent. GitHub can see your IP address and device
> type, as with any download. TallyLift has no analytics.

Permission screen, shown before Android's settings page:

> **Allow TallyLift to install its own updates.** To install an update, Android needs you to switch on "Install unknown
> apps" for TallyLift. TallyLift uses this only to install its own updates from this project's releases and refuses to
> install anything else. Android still asks you to confirm each update. You can switch the permission off at any time
> in Android settings, and update by hand instead.

Update row text (replaces `updateStrings.rowText`): "Looks up the newest release on GitHub. Tap Update now to download and install it."

Notes for the PR that ships this:

- Never write "verified safe". The `.sha256` file sits beside the APK, so it detects a damaged download. The signing
  key check, which Android also enforces, is the real protection.
- Say "your changes are synced first" on the update screen only if the screen does that (#527 scope).
- `docs/install.md` "What leaves your device": "…or tap Check for updates or Update now."

## SECURITY.md

Now: unchanged except a sentence naming the planned check (below). When #526 ships, change the host bullet to:

> The app's web code talks only to `api.github.com` (sync and update check) and `api.anthropic.com` (AI coach, only
> with your own key), and its content security policy allows no other hosts. The in-app update (Update now) downloads
> from `github.com` release assets (`https://github.com/Mardzy/tallylift/releases/download/…`, which GitHub redirects to
> its release file servers) from native code, outside that policy; it installs only an APK named
> `TallyLift-<version>.apk` for `app.tallylift`, newer than the installed one, with the same signing certificate. The
> app also gains Android's `REQUEST_INSTALL_PACKAGES` permission, used only for this.
