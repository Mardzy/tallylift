# Android device checklist

Run this on your phone after any change to `src-tauri/`, the fs plugin or its scope. Tick each box (copy this list into
the PR or issue and tick it there). Anything that fails: note the step and what you saw, plus `adb logcat` output if it crashed.

App id: `app.tallylift`. Commands run from the repo root on your Mac with the phone plugged in (`adb devices` lists it).

Upgrading from an older debug build? Its id ended in `.spike`, which Android treats as a different app. Sync your data first, then uninstall that app (`adb shell pm list packages | grep tallylift` shows the old id, `adb uninstall <that id>` removes it).

## 1. Build and install

- [ ] `pnpm install` then `pnpm android:init` finishes (first time only; creates `src-tauri/gen/android`)
- [ ] `pnpm android:build` produces the debug APK
- [ ] `adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk` prints `Success`
- [ ] The **TallyLift** icon is on the home screen and the app opens to the welcome screen (no white screen, no crash)

## 2. Log a set

- [ ] Tap **Try with sample data**. The Train tab shows a workout with exercises and prefilled targets
- [ ] The welcome screen did **not** offer "Use an existing data folder" (it is hidden on Android on purpose)
- [ ] Open an exercise, enter a weight and reps with the number keypad (the keypad does not hide the input), tap Save
- [ ] The set appears under the exercise straight away

## 3. Close and reopen

- [ ] Swipe the app away from recent apps (a real close, not just Home), then open it again
- [ ] It opens on the workout, not the welcome screen, and the set from step 2 is still there
- [ ] Android Back from a sub-screen goes back inside the app; Back on the main screen leaves the app

## 4. Read the file with `adb run-as`

Debug builds only. This proves the set was written to a real file in the coach log format.

```sh
adb shell run-as app.tallylift find . -name "$(date +%F).md"
adb shell run-as app.tallylift cat <path printed above>
```

- [ ] `find` prints a path like `./…/athletes/sam/log/YYYY-MM-DD.md` for today
- [ ] `cat` shows the set you logged under `## Actual` (exercise name, weight × reps)
- [ ] `adb shell run-as app.tallylift ls -a <data folder>` shows `.coach.json` (dotfiles are in the fs scope)

## 5. Report

- [ ] Phone model and Android version: ______
- [ ] If all of the above passed: commit `src-tauri/gen/android` (the `.gitignore` already leaves out its build output and
      `local.properties`) and push it to the silo 8 PR
