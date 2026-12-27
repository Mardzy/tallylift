# Desktop audit: Windows and Linux

What was checked for [#721](https://github.com/Mardzy/tallylift/issues/721) (part of the Windows and Linux epic,
[#723](https://github.com/Mardzy/tallylift/issues/723)), how, and what is still open. The manual list to run on a real
machine is [desktop-smoke.md](desktop-smoke.md).

Linux was run twice, under Xvfb on Ubuntu 24.04: 2026-12-24 on a source build, 2026-12-26 on the released `.deb` (with
openbox, GNOME Keyring and the GTK file portal). It starts, shows the welcome screen and works with the closed CSP; the
second run also logged a set that survived a restart. The defects found are fixed: the zip export included WebKit's
storage, nothing said the secret service was missing, and the install guide named the package `tallylift` when it is
`tally-lift`. What the runs did not show, besides what is under "Not checked":

- Alt+Left does nothing on Linux (WebDriver run); the Back control works. Smoke step 10 expects Alt+Left, so a failure
  there is known.
- The first load's console was not captured, so blocked inline styles or images under the CSP are not ruled out.
- The default theme is Light on every platform; the desktop portal's colour-scheme setting was not tested.
- A beta tag publishes no `latest.json`, so **Install and restart** waits for a stable release.

The full result tables are in the git history of this file (`git log -p -- docs/native/desktop-audit.md`).

To build a Linux binary by hand, use `cargo build --release --features tauri/custom-protocol` (what `pnpm tauri build`
does). A plain `cargo build --release` loads the dev server URL and shows "Could not connect to localhost".

The findings below come from reading the code and the platform's documentation, not from seeing them on a screen,
unless a row says it was run on Linux.

## Findings

| # | Area | Finding | Action |
|---|---|---|---|
| 1 | Secret store | The keyring plugin was compiled for Android and macOS only, so the AI coach key and GitHub token could not be saved on Windows or Linux. | Fixed in [#729](https://github.com/Mardzy/tallylift/pull/729) (Credential Manager, Secret Service). Re-check on a real machine once it merges (smoke list, step 7). |
| 2 | Updates | The updater was compiled for macOS only, so Windows and Linux showed the "Open release page" link. | [#718](https://github.com/Mardzy/tallylift/issues/718) extends Install and restart to Windows and the Linux AppImage; see [releasing.md](../releasing.md#mac-updates). |
| 3 | Window height | The window opened 860 logical pixels tall. A 1080p screen at 125% scaling has about 830 logical pixels of working area, and 1366×768 laptops about 730, so the title bar or the bottom navigation could fall off screen. | Fixed here: default height 720, still above the 560 minimum. Not seen on a real Windows machine. |
| 4 | Data folder | `appDataDir()` is `%APPDATA%\app.tallylift` (Roaming) on Windows and `$XDG_DATA_HOME` or `~/.local/share/app.tallylift` on Linux. Both are inside the fs scope (`$APPDATA/**`). A folder picked with **Use an existing data folder** is added to the scope by the dialog plugin and kept by persisted-scope. | None. Smoke steps 3 and 4. |
| 5 | Export | The save dialog and `writeFile` path are the same on every desktop; a path the person picks is added to the fs scope by the dialog plugin. The empty file is removed if the write fails. | None. Smoke step 6. |
| 6 | Dark mode | `useDarkMode` follows `prefers-color-scheme`. WebView2 reports the Windows app mode. WebKitGTK reports the GTK theme or the desktop's colour-scheme setting, which depends on the version and the desktop. | Smoke step 9. If WebKitGTK does not follow the desktop, document it in the install guide rather than add a Linux-only detector. |
| 7 | External links | Only `https://` URLs open, through the opener plugin (`ShellExecute` on Windows, `xdg-open` on Linux). A Linux machine without `xdg-open` cannot open links. | Smoke step 8. |
| 8 | Keyboard | The app defines no shortcuts of its own. Dialogs and sheets close with Esc through Fluent. Back is the app's own history. | Smoke step 10. |
| 9 | CSP | `http://ipc.localhost` (WebView2's command channel) and `ipc:` (WebKitGTK) are both in `connect-src`. Linux was run and works. Windows is not run. | Smoke step 11: open DevTools and confirm no CSP errors on both. |
| 10 | NVIDIA and Wayland | Some NVIDIA drivers show a blank WebKitGTK window under Wayland. The usual workaround is `WEBKIT_DISABLE_DMABUF_RENDERER=1`. | Not seen here, so no code change. Add it to the install guide if a tester hits it. |

## Not checked

- Windows 11: nothing was run. The Windows build is compile-checked in CI ([#717](https://github.com/Mardzy/tallylift/issues/717)) and built by the release workflow, and the launch check starts the built program.
- Linux on Wayland and in a real desktop session; the desktop portal's dark-mode setting.
- The installers themselves (NSIS install and uninstall, `.deb`, `.rpm`).

These need a person with the machines: [desktop-smoke.md](desktop-smoke.md).
