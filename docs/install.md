# Install and update TallyLift

This guide covers [Android](#install-by-hand), [Windows](#install-on-windows), [Linux](#install-on-linux) and [Mac](#install-on-a-mac-with-homebrew).

> **No release exists yet.** The first one comes with the `v0.1.0` tag. Until then the Releases page is empty and
> this guide describes what you will do. (Remove this note when `v0.1.0` ships.)

> **The Windows and Linux builds have never been run.** The release workflow can build them, but nobody has installed
> one yet. The steps below follow what the installers are set up to do, not what anyone has seen. If a step does not
> match what you see, trust your screen and [open an issue](https://github.com/Mardzy/tallylift/issues/new/choose).
> (Remove this note after someone has followed the Windows and Linux sections on a real machine.)

TallyLift for Android is not on Google Play. Each version is a signed APK on the
[GitHub Releases page](https://github.com/Mardzy/tallylift/releases), built by the release workflow
([how releases are made](releasing.md)). You install it by hand once, and then either update by hand or let
[Obtainium](https://obtainium.imranr.dev/) do it. The plan for Macs is in [Install on a Mac with Homebrew](#install-on-a-mac-with-homebrew); Windows and Linux are below.

There are two channels. A plain version such as `0.4.0` is a **stable** release. A version such as `0.4.0-beta.2` is a
**testing** build, marked **Pre-release** on GitHub, for people who want changes early and accept rough edges. Stable
users never see testing builds.

## Before you start: connect GitHub sync

Your training files live in the app's private storage on the phone. They are kept when you update, and lost when you
uninstall (see [What survives what](#what-survives-what)). The way to keep a copy that outlives the phone is to turn on
GitHub sync before you rely on the app: **Sync with GitHub** on the first screen, or later **More > Settings > Data > Change data folder**, which opens that screen again. The steps are in [the private-repository setup guide](sync-setup.md).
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

**Pick one updater and stay with it.** Android remembers which app installed the version you have now. Updates that
need no tap only work when Obtainium itself installed the current version. If you switch between installing by hand,
Obtainium and (later) an updater inside TallyLift, updates ask for a tap again. So choose Obtainium for updates, or
update by hand, but don't mix them.

1. Install Obtainium from [its own page](https://github.com/ImranR98/Obtainium/releases) and open it. Allow it to
   install apps when Android asks.
2. Tap **Add App** and paste `https://github.com/Mardzy/tallylift`.
3. Choose the channel. Leave **Include prereleases** off on the Add App screen for stable releases only. Turn it on to
   also get testing builds (`-beta.N`); Obtainium then offers whichever is newest.
4. Tap **Add**, then install the version it finds.
5. Turn on background updates and notifications, so Obtainium checks without you opening it:
   - In Obtainium, open **Settings** and make sure background updates are on (the setting may be worded a little
     differently in your version).
   - In Android settings > Apps > Obtainium > **Notifications**, allow notifications. Without them Obtainium can
     find an update and you never hear about it.

### When does an update need a tap?

Obtainium tries to install in the background, and it is best effort, not a promise. It can do it without a tap only
when all of these are true:

- Your phone runs Android 12 or newer.
- Obtainium installed the version you have now.
- Background updates are on.

Otherwise Obtainium shows a notification and you tap it to install. That is normal, not a fault.

If you installed TallyLift by hand first, Obtainium picks it up on the first check, as long as it was signed with the
same key (every release is). That first Obtainium update may ask for a tap, because Obtainium didn't install the
version you have. After that, Obtainium is the installer of record and later updates can run in the background.

Your data is safe through all of this. An update keeps what is on the phone, and
[GitHub sync](github-sync.md) is your backup: if something is still waiting to sync when an update installs, it stays
on the phone and syncs afterwards. Details: [What survives what](#what-survives-what).

Obtainium's own description of when it can update in the background is in its
[wiki](https://hamster45105.github.io/Obtainium-Wiki/app_tracking).

## Update by hand

Download the new `TallyLift-<version>.apk` from the Releases page and open it, as in [Install by hand](#install-by-hand).
Android sees the same app id and the same signing key and installs it **over the top**: your data stays.

In the app, **More > About > Check for updates** looks up the newest release on GitHub and tells you if there is a
newer version than yours. It installs nothing. **Open release page** takes you to the download. The check is the only
thing it sends: a request to GitHub for the list of releases.

While GitHub sync is on, the app also looks once after a sync, at most once a day, and shows **Update available** at the
top of More if there is a newer version (tap it to open the release page). It checks only as part of a sync, never on a
timer of its own. Turn it off in **More > Settings > Check for updates when syncing**. When you disconnect sync, the
Update available row goes away; Check for updates in About still works, and a newer release it finds shows the row too.

## Update inside the app

On a Mac, on Windows and in the Linux AppImage, **More > About > Check for updates** shows **Install and restart** when a newer release exists. It downloads the
update from this project's GitHub releases (github.com and GitHub's own file servers), checks its signature against the
key built into TallyLift, installs it and restarts the app. It only downloads when you tap it. No training data, keys or tokens are
sent. On Windows the installer runs in passive mode (a progress bar, no questions), then the app restarts. A Linux `.deb` or `.rpm`
install cannot replace itself: the same screen shows **Open release page**, and you update with `sudo apt install ./TallyLift-<version>-amd64.deb` (or `sudo dnf install`
for the rpm). The rest of this section is about Android.

On Android, **More > About > Check for updates** finds a newer release, and **Update now** installs it without leaving
the app.

- **Update now.** Tap **Update now**. TallyLift downloads `TallyLift-<version>.apk` from this project's GitHub release
  (github.com and GitHub's own file servers, nowhere else), checks that it is the same app, newer than yours and signed
  with the same key, and hands it to Android. Android may show its own **Update** prompt; tap it, and that is the only
  extra tap. Your data stays. If GitHub sync is on, TallyLift first tries to send your waiting changes to GitHub (it
  waits up to 15 seconds), so a copy exists off your phone. If that fails or is slow, the update goes ahead and the
  changes go out after the restart.
- **Updates without the prompt (Android 12 and newer, best effort).** TallyLift asks Android to skip the prompt. Android
  decides: it only agrees when TallyLift installed the version you have now, so the first update through the app still
  asks, and it may ask at other times. When it skips the prompt, the app simply closes while it is replaced: open it
  again. That is the update, not a crash.
- **Allow installs from TallyLift (first time only).** If Android has not allowed it yet, Update now says so and shows
  **Open settings**. That opens Android's **Install unknown apps** setting for TallyLift. Switch it on, come back and tap
  **Update now** again. TallyLift uses the permission only to install its own updates and refuses to install anything
  else. Switch it off again any time; you can still update by hand.
- **One updater rule.** Use **either** Update now **or** Obtainium **or** update by hand, not a mix (see
  [Get updates with Obtainium](#get-updates-with-obtainium)). Android records who installed the app, and mixing makes
  Obtainium's background updates ask for a tap again.
- **Nothing from your phone is sent.** The download carries no training data, keys or tokens. GitHub sees your IP
  address and device type, as with any download. TallyLift only downloads when you tap **Update now**, never in the
  background.
- **Troubleshooting.** *Play Protect asks to scan the app:* that is Android's own feature, and it may send information
  about an app it does not know to Google. Choose to install anyway if you trust the release. *"App not installed":*
  see [Troubleshooting](#troubleshooting). *"Signed with a different key":* the installed build was signed with a
  different key (for example a debug build), so Android won't install over it; uninstall it first, after syncing or
  exporting your data. *"Android needs your permission first":* switch on Install unknown apps for TallyLift, as above.
  *"The update file for this version is not published yet":* try again in a few minutes. *Android 7:* the setting is
  Android's global **Unknown sources** switch, not a per-app one.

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
the phone's protected key storage (the Android Keystore) and go with the app.

## Install on Windows

TallyLift for Windows is an installer, `TallyLift-<version>-x64-setup.exe`, on the
[Releases page](https://github.com/Mardzy/tallylift/releases). It is for 64-bit Windows (Windows 10 or 11 on an Intel or
AMD processor). It installs for your user only, so it asks for no administrator rights.

### Install

1. Open the [Releases page](https://github.com/Mardzy/tallylift/releases), open the newest release, and under **Assets**
   download `TallyLift-<version>-x64-setup.exe`. Also download `TallyLift-<version>-x64-setup.exe.sha256` if you want to
   check the file (next section). Download only from this page.
2. *Optional: check the download* (below).
3. Double-click the installer. Windows will probably show a blue **Windows protected your PC** window (see
   [The Windows warning](#the-windows-warning-is-expected)). Choose **More info**, then **Run anyway**.
4. Follow the installer and open TallyLift from the Start menu.

If WebView2 (Microsoft's web component, which the app draws itself with) is missing, which is rare on current Windows 10
and 11, the installer downloads it once from Microsoft, so it needs an internet connection that one time.

### Check the download

The `.sha256` file holds the checksum the release workflow computed. Put both files in the same folder, open PowerShell
there and run:

```powershell
Get-FileHash .\TallyLift-<version>-x64-setup.exe -Algorithm SHA256
Get-Content .\TallyLift-<version>-x64-setup.exe.sha256
```

The long hexadecimal value after `Hash` in the first output must match the one at the start of the first line of the second command's output, letter
for letter (capital or small letters make no difference). If they differ, delete the file and download it again from
the Releases page. A match shows that the file is the one the release workflow made, not damaged on the way. It is no
substitute for downloading from the right page: anyone who could replace the installer could replace the checksum next to it.

### The Windows warning is expected

TallyLift is **not signed** with a code-signing certificate. Those cost money every year, and this is a free project
(the options for later are in [Releasing](releasing.md#code-signing-on-windows)). Windows trusts an installer
for a program it has not seen many people run, or one with a known publisher. So:

- **SmartScreen** shows "Windows protected your PC" and a note that Microsoft Defender SmartScreen prevented an
  unrecognised app from starting. Choose **More info**, then **Run anyway**.
- Windows may also show **Publisher: Unknown publisher**. That is the same cause: no certificate.

This does not mean Windows found a problem in TallyLift. It means Windows cannot tell who made it. The checksum above and
the Releases page are how you know the file is the real one. If you would rather not click through, wait for a
package-manager install (winget or Scoop), which is planned but does not exist yet.

### Where your data is

- **In the app's own folder** if you start with sample data, an empty start or GitHub sync. That folder is called
  `app.tallylift` and is normally under `%APPDATA%` (`C:\Users\<you>\AppData\Roaming\app.tallylift`). This is where
  Tauri puts it by default and it has not been checked on a Windows machine yet.
- **In a folder you pick** if you choose **Use an existing data folder** on the first screen. Your files are plain markdown in that
  folder.

### What survives what

| | Your data |
|---|---|
| Install a newer version over the old one | Kept |
| Uninstall | A folder you picked is **kept**. The app's own `app.tallylift` folder is **not** guaranteed to be kept: export or sync first. |
| GitHub copy | Untouched by all of the above |

Turn on [GitHub sync](sync-setup.md) before you rely on the app, or use **More > Settings > Data > Export my data** to
save a zip.

### Update and uninstall

- **Update.** The Windows app does not update itself. **More > About > Check for updates** tells you when there is a
  newer release and opens its page. Download the new `x64-setup.exe` and run it: it installs over the old version.
- **Uninstall.** Settings > Apps > Installed apps > TallyLift > **Uninstall**.

### Your GitHub token and AI coach key

TallyLift keeps them in Windows Credential Manager, not in your files. Remove them in the app (**More > GitHub sync** and
the AI coach settings) or in Credential Manager. This has not been tried on a real Windows machine yet.

## Install on Linux

TallyLift for Linux comes in three files on the [Releases page](https://github.com/Mardzy/tallylift/releases), all for
64-bit x86 (x86_64 or amd64) computers:

| File | For |
|---|---|
| `TallyLift-<version>-x86_64.AppImage` | Any distribution. One file you run; nothing is installed. |
| `TallyLift-<version>-amd64.deb` | Debian, Ubuntu, Linux Mint and relatives. |
| `TallyLift-<version>-x86_64.rpm` | Fedora, openSUSE, RHEL and relatives. |

Each has a `.sha256` file next to it. There is no Arm build.

TallyLift needs WebKitGTK 4.1 (the web component it draws with). The `.deb` and `.rpm` ask your package manager for it.
The AppImage expects it on your system.

### Check the download

Put the file and its `.sha256` file in one folder and run, in a terminal there:

```sh
sha256sum -c TallyLift-<version>-x86_64.AppImage.sha256
```

It prints `OK`. Use the matching file name for the `.deb` or `.rpm`.

### AppImage

```sh
chmod +x TallyLift-<version>-x86_64.AppImage
./TallyLift-<version>-x86_64.AppImage
```

If it says it cannot run because of **FUSE** (or `libfuse.so.2`), your system lacks the library AppImages use to mount
themselves. Either install it (`sudo apt install libfuse2`, on Ubuntu 24.04 `libfuse2t64`; on Fedora `sudo dnf install fuse-libs`),
or run it without FUSE:

```sh
./TallyLift-<version>-x86_64.AppImage --appimage-extract-and-run
```

To update, download the new AppImage and replace the old file. To uninstall, delete the file.

### Debian, Ubuntu and relatives (.deb)

```sh
sudo apt install ./TallyLift-<version>-amd64.deb
```

Keep the `./`: it tells `apt` this is a file. To update, install the new `.deb` the same way. To uninstall:
`sudo apt remove tallylift`.

### Fedora and relatives (.rpm)

```sh
sudo dnf install ./TallyLift-<version>-x86_64.rpm
```

To update, install the new `.rpm` the same way. To uninstall: `sudo dnf remove tallylift`. (The package name is the
app's name in lower case; `rpm -qa | grep -i tallylift` shows the exact one.)

### Updates on Linux

None of these update themselves, and no repository offers them (so `apt upgrade` and `dnf upgrade` don't see
TallyLift). **More > About > Check for updates** tells you when there is a newer release and opens its page.

### Where your data is

As on Windows, the app's own folder is `app.tallylift`, normally at `~/.local/share/app.tallylift` (not checked on a
Linux machine yet), or the folder you pick. Removing the package or the AppImage does not touch a folder you picked.
Turn on [GitHub sync](sync-setup.md) or **Export my data** for a copy.

### Your GitHub token and AI coach key

TallyLift keeps them in the Secret Service, the desktop keyring (GNOME Keyring or KWallet). **A Secret Service must be
running**: most desktop sessions have one, but a minimal window manager or a bare server may not. If none is running,
TallyLift says so and saves nothing, so GitHub sync and the AI coach cannot be connected until you start one (for example
install `gnome-keyring` and log in again). Logging, plans and Export work either way. This has not been tried on a real
Linux machine yet.

## Install on a Mac with Homebrew

> **Not available yet.** None of this works until the release has a dmg and the Homebrew tap `Mardzy/homebrew-tallylift`
> exists ([#519](https://github.com/Mardzy/tallylift/issues/519); its files are in
> [`packaging/homebrew-tap`](../packaging/homebrew-tap/SETUP.md)). Until then `brew` will answer that it can't find the
> tap or the cask. Remove this note when the tap is live and its install has been checked on a Mac.

[Homebrew](https://brew.sh/) is a package manager for macOS. It installs TallyLift from a *tap*, which is a GitHub
repository of install recipes. Ours is `Mardzy/homebrew-tallylift`, and its recipe for TallyLift is a *cask* that
downloads the dmg from the [Releases page](https://github.com/Mardzy/tallylift/releases) and puts
`TallyLift.app` in your Applications folder.

### Install

```sh
brew install --cask mardzy/tallylift/tallylift
```

The long name tells Homebrew which tap to use, so you don't need `brew tap` first. Then open TallyLift from
Applications or Spotlight. TallyLift needs macOS 11 (Big Sur) or newer.

The Mac build is only ad-hoc signed, not notarized (it needs Apple's paid developer program, which TallyLift does not
use, [#515](https://github.com/Mardzy/tallylift/issues/515)). macOS would normally block an app like that. The cask
therefore runs `xattr -dr com.apple.quarantine` on `TallyLift.app` right after Homebrew copies it to Applications, which
removes the flag Gatekeeper checks, so the app opens without a warning. It touches only that one app. If macOS still
blocks it, see [Install a Mac dmg by hand](#install-a-mac-dmg-by-hand) for the manual steps.

The shorter `brew install tallylift` only works once TallyLift is in Homebrew's official cask list
([#522](https://github.com/Mardzy/tallylift/issues/522)). That is a separate request to the Homebrew project, and it
may not be accepted. Use the long form until this page says otherwise.

### Install a Mac dmg by hand

Download `TallyLift-<version>-universal.dmg` from the Releases page, open it, and drag TallyLift to Applications. The first
time, macOS says it "cannot be opened because the developer cannot be verified" because the app is not notarized. Either
open System Settings > Privacy & Security, scroll to the message about TallyLift and choose **Open Anyway**; or run
`xattr -dr com.apple.quarantine /Applications/TallyLift.app` in Terminal. (On macOS 15 and later, right-click > **Open**
no longer works; on older versions it does.) You only do this once: the in-app updater's downloads are not blocked. After
an update macOS may ask once for access to the Keychain, where the app keeps your GitHub token and Anthropic key; that is
expected, because the ad-hoc signature changes with each build.

### Update

```sh
brew update
brew upgrade --cask tallylift
```

`brew update` refreshes the list of versions, and `brew upgrade` installs the newer one over the old. Your training
files are in the folder you picked, not in the app, so an update keeps them.

### Uninstall

```sh
brew uninstall --cask tallylift
```

This removes `TallyLift.app`. Your training files stay where you chose to keep them, and your GitHub copy is untouched.
To also remove the small files the app keeps for itself, such as settings, use `--zap`:

```sh
brew uninstall --cask --zap tallylift
```

`--zap` never deletes the folder you picked for your training files. It also leaves your GitHub token and AI coach key,
which TallyLift keeps in the macOS Keychain. Delete them in Keychain Access (search for `tallylift`), or remove them in
the app first (**More > GitHub sync** and the AI coach settings). If you don't use GitHub sync, export your data
first (**More > Settings > Data > Export my data**).

### Without Homebrew

Follow [Install a Mac dmg by hand](#install-a-mac-dmg-by-hand). To update, download the new dmg and replace the app, or
use **About > Check for updates** in the app. Don't mix this with Homebrew: if Homebrew installed the app, update it
with `brew upgrade --cask tallylift`, not the in-app updater, or Homebrew will still think the old version is installed.

## What leaves your device

Nothing, unless you turn on GitHub sync or the AI coach, or tap Check for updates, Update now or Install and restart. With GitHub sync on, a sync also asks GitHub for the release list, at most once a day (you can turn that off in Settings). Update now (Android) and Install and restart (Mac, Windows, Linux AppImage) download the new version from this project's GitHub releases, only when you tap them. The full list is in the app under
**More > About > What leaves your device**, and in the [privacy page](privacy.md).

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

**Obtainium says it found no release.** There may be no stable release yet. Turn on **Include prereleases** for TallyLift
in Obtainium to see testing builds.

**Obtainium installed it, but asks me to tap every time.** Background installs without a tap are best effort. They need
Android 12 or newer, background updates turned on in Obtainium, and Obtainium as the app that installed the current
version. Check each in turn. If you installed or updated TallyLift by hand or with another updater since, Obtainium is
no longer the installer of record: update once with Obtainium (tap when it asks) and stop using other updaters.
A tap on the notification always works.

**Check for updates says GitHub is limiting requests.** Try again in a few minutes, or on another network.

**My data is gone after an update.** An update never removes data. If the app opens on the welcome screen, you
installed under a different signing key (which needs an uninstall) or cleared its storage. Connect GitHub sync with
your repository to get your files back.
