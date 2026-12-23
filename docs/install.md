# Install and update TallyLift on Android

> **No signed release exists yet.** The first one comes with the `v0.1.0` tag. Until then the Releases page is empty and
> this guide describes what you will do. (Remove this note when `v0.1.0` ships.)

TallyLift for Android is not on Google Play. Each version is a signed APK on the
[GitHub Releases page](https://github.com/Mardzy/tallylift/releases), built by the release workflow
([how releases are made](releasing.md)). You install it by hand once, and then either update by hand or let
[Obtainium](https://obtainium.imranr.dev/) do it. There is no Mac download yet.

Until version 1.0.0 every release is marked **Pre-release** on GitHub. That mark is the only sign that a build isn't
final; there is no `-beta` in the version number.

## Before you start: connect GitHub sync

Your training files live in the app's private storage on the phone. They are kept when you update, and lost when you
uninstall (see [What survives what](#what-survives-what)). The way to keep a copy that outlives the phone is to turn on
GitHub sync before you rely on the app: **More > GitHub sync**. The steps are in [the GitHub sync guide](github-sync.md).
Once it says "Everything is synced.", your files are also in your repository.

## Install by hand

1. On your phone, open the [Releases page](https://github.com/Mardzy/tallylift/releases) and open the newest release.
   Pre-releases are listed there too.
2. Under **Assets**, download `TallyLift-<version>.apk`. Also download `TallyLift-<version>.apk.sha256` if you want to
   check the file.
3. *Optional: check the download.* The `.sha256` file holds the checksum the release workflow computed. On a computer,
   put both files in one folder and run `sha256sum -c TallyLift-<version>.apk.sha256`; it prints `OK`. A phone file
   manager or a checksum app that shows the SHA-256 of the APK works too: the two values must be identical.
4. Open the APK from your browser's download list or from your Files app. Android asks whether the app you opened it
   from may install apps. Allow **Install unknown apps** for that browser or file app (Android's wording varies: it
   is a setting called "Install unknown apps" or "Allow from this source"), then go back.
5. Tap **Install**, then **Open**.

The app id is `app.tallylift`. You can turn the "Install unknown apps" permission off again afterwards.

## Get updates with Obtainium

Obtainium is a free, open-source Android app that watches a GitHub repository's releases and installs new APKs when
they appear. It is not made by TallyLift.

1. Install Obtainium from [its own page](https://github.com/ImranR98/Obtainium/releases) and open it. Allow it to
   install apps when Android asks.
2. Tap **Add App** and paste `https://github.com/Mardzy/tallylift`.
3. While TallyLift is below 1.0.0, turn on **Include prereleases** on the Add App screen, after you paste the URL.
   Without it, Obtainium sees no release at all, because every release is a pre-release.
4. Tap **Add**, then install the version it finds.
5. Obtainium checks in the background and notifies you when a new version is out. If it doesn't, allow notifications for
   Obtainium in Android's app settings.

If you already installed TallyLift by hand from the same Releases page, Obtainium picks it up on the first check and
updates it from then on, as long as it was signed with the same key (every release is).

## Update by hand

Download the new `TallyLift-<version>.apk` from the Releases page and open it, as in [Install by hand](#install-by-hand).
Android sees the same app id and the same signing key and installs it **over the top**: your data stays.

In the app, **More > About > Check for updates** looks up the newest release on GitHub and tells you if there is a
newer version than yours. It installs nothing. **Open release page** takes you to the download. The check is the only
thing it sends: a request to GitHub for the list of releases.

## What survives what

| | Your data on the phone | Your data on GitHub |
|---|---|---|
| Update over the top (by hand or Obtainium) | Kept, including changes still waiting to sync | Untouched |
| Uninstall | **Deleted** | Untouched |
| Clear storage in Android settings | **Deleted** | Untouched |
| Installing a build with a different signing key | Not possible: you must uninstall first (below) | Untouched |

After an uninstall, install again, connect GitHub sync with the same repository, and your files come back.

### Back up without GitHub

**More > Settings > Data > Export my data** saves all your files as one zip, a backup you can open on any computer.
Your files are plain markdown, so nothing in the zip needs TallyLift to read it. Export before you uninstall if you
don't use GitHub sync.

## Debug and release builds can't update each other

Release builds are signed with the project's release key, and so is the release workflow's dry-run APK. A debug build
(`pnpm android:build:debug`) and the throwaway APK that CI's `android-apk` job assembles are signed with other keys. Android will not install one over the other and shows
**App not installed**. To switch:

1. Make sure your data is safe: sync it (More > GitHub sync > **Sync now**) or **Export my data**, and keep the zip.
2. Uninstall the installed TallyLift.
3. Install the release APK, then connect GitHub sync with the same repository to get your files back. (An export zip is a backup you read on a computer; the app has no import yet.)

## Uninstall

Android settings > Apps > TallyLift > **Uninstall**, or press and hold the app icon. This deletes the data stored on
the phone (see [What survives what](#what-survives-what)), not your repository, and not the token and key: those are in
the phone's secure storage and go with the app.

## What leaves your device

Nothing, unless you turn on GitHub sync or the AI coach, or tap Check for updates. The full list is in the app under
**More > About > What leaves your device**, and in the [README's Privacy section](../README.md#privacy).

## Troubleshooting

**"App not installed".** Android has an app with the same id signed with a different key (see
[Debug and release builds can't update each other](#debug-and-release-builds-cant-update-each-other)), or the APK
download was cut off. Check the checksum and download it again. If the phone says the app "conflicts with an existing
package", uninstall the other TallyLift first.

**"Install blocked" or the install button is grey.** The browser or file app you opened the APK from isn't allowed to
install apps. Allow **Install unknown apps** for it (step 4 of [Install by hand](#install-by-hand)).

**Play Protect warns about an unknown developer, or "Blocked by Play Protect".** TallyLift is signed by its maker, not
by Google Play, and Play Protect warns about apps it hasn't seen. Tap **More details** and then **Install anyway**.
Check the SHA-256 first if you are unsure where the file came from: only download it from the
[Releases page](https://github.com/Mardzy/tallylift/releases).

**Obtainium says it found no release.** Turn on **Include prereleases** for TallyLift in Obtainium (every release is a
pre-release until 1.0.0).

**Check for updates says GitHub is limiting requests.** Try again in a few minutes, or on another network.

**My data is gone after an update.** An update never removes data. If the app opens on the welcome screen, you
installed under a different signing key (which needs an uninstall) or cleared its storage. Connect GitHub sync with
your repository to get your files back.
