# Desktop smoke checklist (Windows and Linux)

Run this once on **Windows 11** and once on **Ubuntu** with the first beta build, before announcing the downloads, and
write the result on the epic ([#723](https://github.com/Mardzy/tallylift/issues/723)). Copy the list into the epic
comment and tick it there. For a step that fails, write its number, what you saw and what you expected, and for a crash
the output from running the program in a terminal. The shorter automatic check is the launch check in the release
workflow's dry run ([docs/releasing.md](../releasing.md)). It only proves the program starts. What it cannot see is below.

The Android and Mac lists are [mvp-smoke.md](mvp-smoke.md) (a release is checked there too). What was already checked
and what is known is in [desktop-audit.md](desktop-audit.md).

Machine: ______ (Windows 11 version, or Ubuntu version and Wayland or X11) · Build: ______ · Date: ______

## Before you start

- [ ] The installer or package from the GitHub Release, with its `.sha256` checked
- [ ] No older TallyLift is installed (except for step 12)
- [ ] A fine-grained GitHub token for a **scratch** copy of the training repo, and an Anthropic key you can spend a little on
- [ ] Linux only: a Secret Service running (GNOME Keyring or KWallet). A stock Ubuntu desktop has one

## 1. Install

- [ ] **Windows:** run `TallyLift-<version>-x64-setup.exe`. SmartScreen shows "Windows protected your PC": **More info**, **Run anyway**. It installs for you only, with no admin prompt, and adds a Start menu entry
- [ ] **Linux:** `chmod +x` and run the AppImage, or `sudo apt install ./TallyLift-<version>-amd64.deb`, or `sudo dnf install ./TallyLift-<version>-x86_64.rpm`. The app shows in the application menu (deb and rpm)

## 2. First run

- [ ] The window opens, fully on screen with its title bar and the bottom navigation visible, showing the welcome screen with the Health and safety notice
- [ ] **Get started** offers the five starts **and** "Use an existing data folder" (it is offered on desktop)
- [ ] **Try with sample data** opens Train with a workout and prefilled targets
- [ ] The window can be resized down to its minimum and up to full screen; nothing overlaps, and the layout changes to the wide one at large sizes

## 3. Log a set (app data folder)

- [ ] Enter a weight and reps with the keyboard (Tab moves between fields), **Log set**: the set shows straight away
- [ ] Close the window and start the app again: it opens on Train with the set still there
- [ ] The files are in the data folder: Windows `%APPDATA%\app.tallylift`, Linux `~/.local/share/app.tallylift`

## 4. Use an existing data folder

- [ ] Uninstall or clear the data folder, start again, **Use an existing data folder**: the system folder picker opens
- [ ] Pick a copy of the training data (not the real one). Train and Results show its history
- [ ] Log a set, then look in the folder: the day's markdown file has the new line
- [ ] Close and reopen the app: it remembers the folder without asking again

## 5. Scrolling and layout

- [ ] The Train and Results lists scroll with the mouse wheel and the scrollbar, and the scrollbar does not cover the right edge of the content
- [ ] Open a bottom sheet (for example the AI coach) at a wide window: it reaches both edges, with no gap at the right where a scrollbar was

## 6. Export

- [ ] More, **Export my data**: the system save dialog opens with a `.zip` name
- [ ] Save it; unzip it and check the files match the data folder
- [ ] Export again to the same name and agree to replace: the zip is valid. Cancel the dialog: the app says nothing went wrong

## 7. Secrets: AI coach key and GitHub token

- [ ] Open the AI coach, save the Anthropic key: it is accepted, and the coach answers
- [ ] Close and reopen the app: the coach still has the key (no "add a key" screen)
- [ ] **Windows:** Credential Manager lists a TallyLift entry. **Linux:** Passwords and Keys (Seahorse) or KWallet shows one
- [ ] Remove the key in Settings: the coach asks for a key again, and the entry is gone from the credential store
- [ ] **Linux without a Secret Service** (stop it, or use a minimal desktop): saving says that the computer has no secret service and that nothing was saved. Nothing is written to the data folder
- [ ] Sync with GitHub: connect with the scratch token, sync, close and reopen: still connected, and a change reaches the scratch repo. Disconnect removes the token

## 8. Links

- [ ] More, About: a link (for example the licences or the privacy page) opens in the default browser, not inside the app window

## 9. Dark mode

- [ ] With Settings, Theme on **Follow system**, switch the operating system between light and dark while the app is open: the app follows without a restart
- [ ] Choose Light and Dark in Settings: the app obeys, whatever the system says

## 10. Keyboard

- [ ] Esc closes a dialog, a sheet and the AI coach panel
- [ ] Tab reaches every control on Train in a sensible order, with a visible focus ring
- [ ] Alt+Left (or the app's Back control) goes back one screen, as on the phone; on the first screen it does nothing and does not close the app

## 11. Content security policy

- [ ] Open the developer tools of the webview (a debug build, or `pnpm desktop`; the release app has none) and walk steps 2, 3, 6 and 7: **no** CSP errors in the console
- [ ] Windows is checked with WebView2 (`http://ipc.localhost` calls succeed), Linux with WebKitGTK

## 12. Update from the previous build

- [ ] Install build N, log a set, then install build N+1 over it: the set is still there, and so are the key and the sync connection
- [ ] The About or update screen shows the new version. (Until in-app updates reach Windows and Linux, #718, the app shows the release page link: opening it works)

## 13. Uninstall

- [ ] **Windows:** Settings, Apps, uninstall: the program and Start menu entry go. The data folder is kept (say so in the install guide if that is the intent)
- [ ] **Linux:** `sudo apt remove tallylift` (or delete the AppImage). The data folder is kept
- [ ] Reinstall: the old data is still there

## What the automatic check covers

The dry run's launch check starts the built program and fails the job if it exits within 15 seconds. It does not click, so
it does not see a blank or broken window, a failed secret store, a failed dialog or any step above.
