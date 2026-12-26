# MVP smoke checklist

Run this on your phone for every release candidate, before you publish the release. It covers every journey, update
safety, accessibility and offline use. The shorter [Android device checklist](android-device-checklist.md) is for a
change to the native shell; this one is for a release.

Copy the list into the release PR or issue and tick it there. For a step that fails, write the step number, what you
saw and what you expected, and attach `adb logcat` output if the app crashed. A step marked *(when it ships)* belongs to
a feature that may not be in this build yet: if the feature is missing, write "not in this build" instead of failing
the run. Keep this file in step with the app: a PR that changes a journey updates its section here
([#306](https://github.com/Mardzy/tallylift/issues/306), part of [#295](https://github.com/Mardzy/tallylift/issues/295)).

## Before you start

- [ ] You have the **release APK** of the candidate (signed, from the GitHub Release or `pnpm android:build`), not a debug build
- [ ] You have the **previous release APK** (N) as well, for section 12
- [ ] The phone has a normal network connection, and a GitHub fine-grained token with Contents read and write on a
      scratch copy of the training repo (not the real one) for section 9. Sync can be connected on the first screen or
      later from More, **GitHub sync**, but it replaces the data shown, so do section 9 on its own fresh install after section 8
- [ ] An Anthropic API key you can spend a little on, for section 10
- [ ] No older TallyLift is installed, unless you are doing section 12 on purpose

App id: `app.tallylift`. Release candidate version: ______

## 1. First run

- [ ] Open the app on a fresh install. It shows the welcome screen with **Get started** and the Health and safety notice;
      the screen says tapping it means you agree to that text
- [ ] Tap **Get started**. "How do you want to start?" offers **Build my split**, **Start empty**, **Import a shared split**
      (disabled, "Coming soon"), **Sync with GitHub** and **Try with sample data**
- [ ] "Use an existing data folder" is **not** offered (hidden on Android on purpose)
- [ ] **Back** returns to the welcome screen
- [ ] **Try with sample data** opens Train with a sample workout and prefilled targets
- [ ] More, About, **Health and safety** shows the notice (not medical advice, talk to a doctor first)
- [ ] Clear the app's storage in Android settings, **Get started**, **Start empty**: Train shows "No active split" and **Build my split**
- [ ] Clear storage again, **Get started**, **Build my split** walks you through naming a split, adding sessions and
      exercises, and saving. Train then shows the first session as "Up next"
- [ ] Leave the builder half-way (press Back out of it): Train (or Splits) offers "Unfinished split" with **Continue**
      and **Discard draft**. **Continue** returns to where you stopped

## 2. Plan and rotation

- [ ] Train, **Overview** shows the week and the rotation, with today's session marked
- [ ] **Do a different session** lists your sessions; picking one switches today's workout
- [ ] More, **Splits** opens your sessions and their exercises; add an exercise to a session and it appears in Train
- [ ] Edit the rotation (reorder, or add a spare session outside the rotation); Train's "Up next" follows it
- [ ] **Save as a session** turns today's workout into a saved session

## 3. Train: log, fix, delete, rest timer, done

- [ ] Open an exercise, enter a weight and reps with the number keypad; the keypad does not hide the input
- [ ] Tap Save. The set shows in the exercise straight away, and a second set can follow
- [ ] Tap a logged set, change the weight, save: the set shows the new value
- [ ] Delete a logged set: it goes, with an **Undo** that brings it back
- [ ] After a set is saved a **Rest m:ss** counter counts up under the set entry (for example "Rest 1:24"); after the
      next set it restarts at 0:00. It is not saved and has no alert
- [ ] Tap **Mark exercise done**: it shows "✓ Done" and the count reads "n/m done"; **Reopen** undoes it
- [ ] Mark every exercise done: the last exercise's screen shows **Session complete**, and Results lists the day with its sets
- [ ] To log an exercise that is not in today's session, use More, **Quick add** (section 4)
- [ ] Swipe the app away from recent apps (a real close), reopen: it opens on Train and every set is still there
- [ ] Android Back from a sub-screen goes back inside the app; Back on the main screen leaves the app

## 4. A past day

- [ ] On Train, open the **Calendar** icon, choose a day you logged and tap its session. Its sets show
- [ ] The arrows change month, and Results lists the older days too
- [ ] Log a set on a past day (More, **Quick add**, which logs a set on any day for any exercise); it shows on that day and in Results

## 5. Results and review

- [ ] Results lists finished workouts, newest first; tapping a day shows its sets
- [ ] With no data, Results says "Nothing logged yet" and **Go to Train** goes there
- [ ] **Weekly review** opens and shows sessions per week and lifts *(when a review exists in the data folder)*

## 6. Exercise library

- [ ] More, **Exercises**: search finds an exercise; **Filter** narrows by equipment, muscle and type; **Clear all** resets
- [ ] Open an exercise: its details and history show
- [ ] **Add exercise** with a name saves it and it appears in the list
- [ ] **Edit exercise**, change a field, save: the change shows
- [ ] **Archive** an exercise: it leaves the pickers and the list, with a way to see archived ones; **Restore** brings it back
- [ ] **Delete** works only for an exercise you added and never used, and has an **Undo**

## 7. Profile and measurements

- [ ] More, **Profile** shows you, bodyweight and measurements
- [ ] **Edit profile**: set date of birth, height and a goal; **Save changes** shows "Profile saved" and the age is right
- [ ] **Add bodyweight** with today's date; it lists with the right unit (kg or lb, see section 8)
- [ ] **Add measurements** (for example waist); the entry lists
- [ ] Delete an entry: it goes, with an **Undo**

## 8. Settings

- [ ] More, **Settings**: switch the theme between **Light**, **Dark** and **System**; the whole app follows, and it stays after a restart
- [ ] Switch units between **Metric (kg, cm)** and **Imperial (lb, in)**; Train, Profile and Results show the new unit
- [ ] Turn on **Left-handed mode**: the primary controls and the bottom bar move to the left; turn it off and they return
- [ ] **Change data folder** returns to the first-run screens without deleting the data on the phone *(starting over from sample data to your own data is not built yet)*

## 9. GitHub sync

Sync can be connected at first run (fresh install, or clear storage) or later from More, **GitHub sync**, which is always in More; until sync is connected it opens the connect step.

- [ ] Welcome, **Get started**, **Sync with GitHub**. Enter `owner/repo`, the branch and the token, **Connect**. A wrong
      token shows an error and does not connect; **Back** returns to "How do you want to start?"
- [ ] With a good token it connects and opens Train with the repo's data. More now shows **GitHub sync**
- [ ] Log a set, then More, GitHub sync, **Sync now**. In GitHub, the repo has one new commit like `Log 2026-12-22 (TallyLift, Android)`
- [ ] Change a log file on GitHub (a different line), then **Sync now**: the change arrives on the phone, your set stays
- [ ] Make both sides change the same set line, then **Sync now**: the file shows under "Files that need a choice";
      **Keep mine** pushes yours, **Keep GitHub's** sets your copy aside and it shows under "Set-aside copies" with
      **Put back** and **Delete**
- [ ] More shows a count for files that need a choice
- [ ] **Disconnect** asks first, then removes the token; your data stays on the phone

## 10. AI coach

- [ ] Tap **AI** (the chat button). With no key it says there is no API key and offers **Set up the AI coach**
- [ ] Paste a wrong key: it says the key is not accepted and is not saved. Paste a good key: "Key checked. The AI coach is ready"
- [ ] Type "50 for 10, then 50 for 7" on an exercise's day: the sets are logged and the reply names them
- [ ] A number the assistant was not given in your message shows a confirm card; **Confirm** logs it, **Cancel** does not
- [ ] **Undo** under a change reverts it, and says "Undone"
- [ ] Ask "What did I lift last Push day?" and the answer matches your log
- [ ] More, **AI coach**: **Remove key** asks first; after removing it the coach stops and says so

## 11. Export

- [ ] More, **Settings**, **Export my data** makes a zip of the data folder and the Android share or save sheet opens
      *(when it ships, [#307](https://github.com/Mardzy/tallylift/issues/307) and [#308](https://github.com/Mardzy/tallylift/issues/308))*
- [ ] The saved zip opens on a computer and holds `athletes/`, with the sets you logged under `## Actual`

## 12. Update over the previous release

Needs the previous release APK (N) and the candidate (N+1), signed with the same release key.

Do it once the way a user will (Obtainium or tapping the APK), and once with adb if you want the exact output.

- [ ] Install N: through Obtainium (add `Mardzy/tallylift` as a GitHub source) or by opening the downloaded APK on the
      phone, or `adb install -r <N>.apk` (prints `Success`). Open it and start with sample data or your own
- [ ] Log a set. If sync is connected (section 9), leave one change **unsynced** (airplane mode, section 14, then log a set)
- [ ] Install N+1 over it without uninstalling: Obtainium offers the update and installs it, or tap the new APK and
      choose Update, or `adb install -r <N+1>.apk` (`Success`). Android does not ask you to uninstall, and does not say
      the app is from a different signer
- [ ] Open it. It opens on Train, not the welcome screen, and the set you logged is still there
- [ ] More, About shows the N+1 version ("Version x.y.z"); `aapt dump badging` shows `package: name='app.tallylift'` and a larger `versionCode`
- [ ] Settings, theme, units and the GitHub connection are as you left them
- [ ] The unsynced change from before the update still pushes on **Sync now**
- [ ] The AI coach key is still set (no need to enter it again)
- [ ] A **downgrade** is refused by Android (`INSTALL_FAILED_VERSION_DOWNGRADE`): that is correct

### 12b. Update inside the app ([#526](https://github.com/Mardzy/tallylift/issues/526), [#527](https://github.com/Mardzy/tallylift/issues/527), [#529](https://github.com/Mardzy/tallylift/issues/529))

Use a fresh install of N from the release APK, with sync connected (section 9) and N+1 published as a release. Do not
mix with Obtainium on this install (one-updater rule, [install guide](../install.md)).

- [ ] Install N, log a set, and leave one change unsynced (airplane mode, then log a set; section 14)
- [ ] Back online, **Sync now**. After the sync, More shows **Update available** with N+1. The app also syncs on its own
      (when it opens, after you save, when you come back online); a second sync within a day does not check again *(check with a network inspector or by the row's timestamp)*
- [ ] More > Settings: switch off **Check for updates when syncing**. After the next sync no check is made, and the
      manual **More > About > Check for updates** still works. Switch it back on
- [ ] More > About: **Update now** with "Install unknown apps" off says Android needs your permission and shows **Open settings**,
      which opens Android's setting for TallyLift. Switch it on, come back and tap **Update now** again
- [ ] **Update now** shows progress, then Android's **Update** prompt. Android's prompt is the only extra tap
- [ ] With sync on and one unsynced change, tap **Update now** online: the change reaches GitHub before the install prompt
      (at most 15 seconds' wait). With sync off, or offline, the update goes ahead and nothing is lost
- [ ] Offline, **Update now** is refused and says what to do; nothing is changed
- [ ] After the update the app opens on Train, the set from before is still there and the version is N+1
- [ ] The change that was unsynced before the update still pushes on **Sync now**
- [ ] Settings, theme, units, the GitHub connection and the AI coach key are as you left them
- [ ] Sync off or not connected (on a fresh install): no update row appears by itself, and no check is made
- [ ] The privacy text (More > About > What leaves your device) describes what you just saw

## 13. Accessibility

- [ ] **TalkBack** on: on Train, swiping through reads each exercise with its name, the sets logged and the targets
- [ ] With TalkBack, open the log sheet, enter weight and reps and save; every field announces its label, and Save is reachable
- [ ] TalkBack reads buttons by name, not "button" or "unlabelled" (the AI button, Back, **Calendar**)
- [ ] **Font size** at the largest setting (Android Settings, Display): Train, the log sheet, More and Settings stay readable,
      nothing is cut off, and every button can still be tapped
- [ ] **Left-handed** mode: the log sheet's Save and the bottom bar are within the thumb's reach on the left
- [ ] **Dark mode**, both the app's theme and the system's: text stays readable and no screen flashes white
- [ ] **Display size** at the largest setting: the layout still works

## 14. Offline

The sync steps need sync connected as in section 9; without it, skip them and write "sync not connected".

- [ ] Turn on airplane mode. Open the app: it opens on Train as usual
- [ ] Log a set, fix it, and mark an exercise done; nothing waits or errors about the network
- [ ] The AI coach says it cannot reach the network and does not lose what you typed
- [ ] With sync connected (section 9): More, GitHub sync shows the change waiting, not an error
- [ ] Turn airplane mode off. Within a minute the app syncs on its own, or **Sync now** does; GitHub gets the commit

## 15. Report

- [ ] Phone model: ______
- [ ] Android version: ______
- [ ] App version (More, About): ______  Previous version used in section 12: ______
- [ ] Steps that failed or were unclear: ______
- [ ] Verdict: ship / fix first
