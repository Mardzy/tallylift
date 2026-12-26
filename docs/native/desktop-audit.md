# Desktop audit: Windows and Linux

What was checked for [#721](https://github.com/Mardzy/tallylift/issues/721) (part of the Windows and Linux epic,
[#723](https://github.com/Mardzy/tallylift/issues/723)), how, and what is still open. The manual list to run on a real
machine is [desktop-smoke.md](desktop-smoke.md).

Two kinds of evidence, kept apart on purpose:

- **Run** means the built app was started and used.
- **Read** means the code and config were read and the behaviour comes from the platform's documentation. It is not yet
  seen on a screen.

## Run: Linux, 2026-12-24

Ubuntu 24.04, WebKitGTK 4.1, Xvfb (no window manager, no desktop portal, no Secret Service). Built with
`cargo build --release --features tauri/custom-protocol` (what `pnpm tauri build` does; a plain `cargo build --release`
loads the dev server URL and shows "Could not connect to localhost").

| Check | Result |
|---|---|
| Starts and stays up | Yes. Only harmless warnings: no AT-SPI accessibility bus, and no DRI3 (software rendering in Xvfb). |
| Window | Opens at the configured 480 wide, and at its configured height. Shows the welcome screen. |
| Closed CSP | The app works end to end under it: the welcome screen renders with bundled fonts, **Get started** and **Try with sample data** go through, and the Train screen shows a workout. Fonts, scripts and the `ipc:` command channel are therefore not blocked. A blocked inline style or image would not show here: the browser console was not read. |
| Data folder | Created at `~/.local/share/app.tallylift/` (`exercises.md`, `.coach.json`) through the fs plugin. |
| Scrollbar | WebKitGTK draws a classic scrollbar on Train. The content is not covered by it ([screenshot](../screenshots/desktop-linux/train-linux-xvfb.png)). |
| Launch check script | `scripts/desktop-launch-check.sh` passes on this binary and fails on `/bin/false`. |

## Run: Linux, 2026-12-26 (released v0.2.0-beta.1)

The `.deb` from the GitHub Release, installed on Ubuntu 24.04 (WebKitGTK 2.52) in a container: Xvfb, openbox, GNOME
Keyring, the GTK file portal, driven through WebKitWebDriver. No real desktop session or graphics card.

| Check | Result |
|---|---|
| First run, sample data, log a set with the keyboard, restart | Works; the set is in the day's file and still there. |
| Window | 480 x 720 on a 768-pixel-high screen, title bar and bottom bar visible. |
| Export | The save dialog opens; save, replace and cancel work. **Defect:** the zip also held WebKit's storage and caches, which share the app's folder on Linux. Fixed. |
| Keyring | Save, read and delete work with GNOME Keyring. **Defect:** with no keyring on the session bus the app did not say the secret service is missing. Fixed. |
| Theme, **System** | Follows a GTK theme change while open. The default is Light on every platform. The desktop portal's colour-scheme setting was not tested. |
| Links | Reach `xdg-open` with the right address. |
| Keyboard | Tab and Esc work. Alt+Left does nothing; the Back control works. |
| CSP | No violations or console errors on the screens walked (first load itself not captured). |
| Packages | The `.deb` and `.rpm` are both named `tally-lift`; the install guide said `tallylift`. Fixed. |
| Update check | Handles GitHub's rate limit. `latest.json` is not published yet, so **Install and restart** cannot work for any desktop build until a release run succeeds. |

## Read: findings

| # | Area | Finding | Action |
|---|---|---|---|
| 1 | Secret store | The keyring plugin was compiled for Android and macOS only, so the AI coach key and GitHub token could not be saved on Windows or Linux. | Fixed in [#729](https://github.com/Mardzy/tallylift/pull/729) (Credential Manager, Secret Service). Re-check on a real machine once it merges (smoke list, step 7). |
| 2 | Updates | The updater is compiled for macOS only. Windows and Linux show the "Open release page" link. | [#718](https://github.com/Mardzy/tallylift/issues/718), in progress. |
| 3 | Window height | The window opened 860 logical pixels tall. A 1080p screen at 125% scaling has about 830 logical pixels of working area, and 1366×768 laptops about 730, so the title bar or the bottom navigation could fall off screen. | Fixed here: default height 720, still above the 560 minimum. Not seen on a real Windows machine. |
| 4 | Data folder | `appDataDir()` is `%APPDATA%\app.tallylift` (Roaming) on Windows and `$XDG_DATA_HOME` or `~/.local/share/app.tallylift` on Linux. Both are inside the fs scope (`$APPDATA/**`). A folder picked with **Use an existing data folder** is added to the scope by the dialog plugin and kept by persisted-scope. | None. Smoke steps 3 and 4. |
| 5 | Export | The save dialog and `writeFile` path are the same on every desktop; a path the person picks is added to the fs scope by the dialog plugin. The empty file is removed if the write fails. | None. Smoke step 6. |
| 6 | Dark mode | `useDarkMode` follows `prefers-color-scheme`. WebView2 reports the Windows app mode. WebKitGTK reports the GTK theme or the desktop's colour-scheme setting, which depends on the version and the desktop. | Smoke step 9. If WebKitGTK does not follow the desktop, document it in the install guide rather than add a Linux-only detector. |
| 7 | External links | Only `https://` URLs open, through the opener plugin (`ShellExecute` on Windows, `xdg-open` on Linux). A Linux machine without `xdg-open` cannot open links. | Smoke step 8. |
| 8 | Keyboard | The app defines no shortcuts of its own. Dialogs and sheets close with Esc through Fluent. Back is the app's own history. | Smoke step 10. |
| 9 | CSP | `http://ipc.localhost` (WebView2's command channel) and `ipc:` (WebKitGTK) are both in `connect-src`. Linux is shown working above. Windows is not run. | Smoke step 11: open DevTools and confirm no CSP errors on both. |
| 10 | NVIDIA and Wayland | Some NVIDIA drivers show a blank WebKitGTK window under Wayland. The usual workaround is `WEBKIT_DISABLE_DMABUF_RENDERER=1`. | Not seen here, so no code change. Add it to the install guide if a tester hits it. |

## Not checked

- Windows 11: nothing was run. The Windows build is compile-checked in CI ([#717](https://github.com/Mardzy/tallylift/issues/717)) and built by the release workflow, and the launch check starts the built program.
- Linux on Wayland, and with a real window manager and desktop portal (file dialogs, dark mode).
- The installers themselves (NSIS install and uninstall, `.deb`, `.rpm`).

These need a person with the machines: [desktop-smoke.md](desktop-smoke.md).
