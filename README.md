# TallyLift

**Log sets fast. Your data stays yours.**

TallyLift is a training log that gets out of your way. Open it in the gym, see what you did last time and what to hit
today, tap in your set, and get on with the next one. It runs on Android and Mac, works offline, and needs
no account.

[**Get TallyLift**](#get-tallylift)

<p>
  <img src="docs/images/train.png" alt="Train: today's session, with last time's sets and today's targets" width="23%">
  <img src="docs/images/coach.png" alt="The AI coach logging two sets from one message, with Undo, in dark mode" width="23%">
  <img src="docs/images/progress.png" alt="Exercise history: recent days and a chart of the top set over time" width="23%">
  <img src="docs/images/calendar.png" alt="Calendar: done and planned days in the month" width="23%">
</p>

<sub>Logging on Train, the AI coach, the history of Underhand Lat Pulldown, and the calendar. All made-up data.</sub>

## What you can do with it

### Log a set in seconds

Train opens on today's session. Every set shows **Last** (what you did) beside **Today** (the target), with plus and minus
steppers, or type it: `62.5`, or `BW+10` for bodyweight plus ten. Log it and a rest timer starts counting. Got one wrong?
Edit it or delete it, and **Undo** is right there. Mark the exercise done, tap **Next**, and the page ends on **Session
complete**.

Did something else today? **Do a different session** swaps in any session of your split (the rotation carries on from
it), **Log a workout** records a one-off without touching your split (and can save it as a session afterwards), and
**Quick add** logs a single set on any day.

### Splits and planning

- **Build a split in a minute.** A short wizard asks about your week and builds sessions, exercises, sets and reps. Not
  sure? It starts you on full body. Or read the guide to four popular splits (full body, upper / lower, push / pull /
  legs, body-part) and start from one as an editable example.
- **Run it your way.** Sessions, their order, the **rotation** that decides what is up next, add, reorder and remove
  exercises, rename. **Pause** or **End** a split without losing a single logged day, keep several in **Saved
  splits** and bring one back with **Use this split**.
- **Plan ahead.** On the calendar, tap a day coming up to put a session of your split on it, move it, swap its session
  or remove it, or lay your rotation over two or four weeks. It
  shows the month's done, planned and activity days. Miss a planned day and the plans move along rather than piling up.
- **Activities.** Add a run, a ride or a walk with minutes, calories and a note, on today or a day ahead, next to your lifting.

### An AI coach that does the logging for you

Open the chat from the **AI** button and say what happened, the way you would to a training partner:

> "50 for 10, then 50 for 7" · "weighed 82.4 this morning" · "start push day" · "what did I lift last Push day?"

It can log, correct and delete sets, start or swap a session, add bodyweight and measurements, edit your profile, build,
edit, duplicate, pause or delete splits and sessions, and manage your exercise library. It can also look things up:
today's workout, any past day, one exercise over time, your profile, the weekly reviews. Answers link straight to the
day or screen they talk about.

You stay in control:

- **It uses the same commands as the screens**, so there is no second, riskier way for it to change your files.
- **Numbers you type are saved at once, with Undo.** If a number in its reply is not one you typed (or looks swapped,
  like 8 kg for 60 reps) it shows a card and waits for you instead.
- **Anything structural waits for your OK.** Changes to a split, a session or an exercise, and every delete, show a card
  with exactly what will change. You tap **Apply** or cancel. Big batches wait in one card.
- **It checks again before it writes.** If the thing on the card changed in the meantime, nothing runs.
- **Bring your own key.** It is Claude, called with your own Anthropic API key (choose Opus, Sonnet or Haiku in
  settings), so you pay Anthropic per message and TallyLift adds nothing. The key lives in the Android Keystore or macOS
  Keychain, never in your data folder, your GitHub repo or the export zip. No key, nothing is sent. [What it sends](docs/privacy.md).

Everything else in TallyLift works without it, and offline. [How the AI coach works](docs/agent.md).

### Results, reviews and your numbers

- **Every day, one view.** Results lists all logged days by month, and a past day opens in the same view as today.
- **Weekly reviews.** If you use the [coach plugin](https://github.com/Mardzy/training), its `/coach:review` files show
  up under Results: sessions per week, each lift's first and latest Set 1 with an up / flat / down trend (from
  estimated 1RM), and the changes it proposes, split into point and structural ones.
- **Exercise history.** Every exercise has its own page with a chart of your top set over time and every day you did it.
- **Your body.** Bodyweight and measurements over time, a profile (date of birth, height, goals), metric or imperial
  anywhere, kept in kg and cm underneath.

### A library of exercises, yours to shape

Search by name, alias, equipment or muscle, and filter by any of them. Add your own, edit, archive (old logs keep
showing it) or delete one nothing uses.

### Your data, your repo

- **Plain markdown.** Workouts are ordinary text files in a folder you pick (desktop) or in the app's storage (Android).
  Open them in any editor. There is no account and no server.
- **GitHub sync.** Connect a private repository with a fine-grained token and TallyLift keeps a local copy, queues
  changes, pushes them in one commit and pulls the rest. It works offline and syncs when you are back. If the phone and
  the coach plugin both changed the same file, the lines are merged. When the same lines clash, you pick **Keep mine** or
  **Keep GitHub's**, and nothing is overwritten silently. [Set it up](docs/sync-setup.md).
- **Same folder as the coach plugin.** Log a set in the app and `/coach:plan` sees it; plan with the coach and the app
  shows it. [The file formats](docs/data-format.md).
- **Export** everything as one zip at any time. Tokens and keys are never in it.
- **Try before you commit.** Sample data fills the app with made-up history so you can look around, and one tap puts you
  back to an empty start.

### Built for the gym

Light, dark or system theme, a **left-handed mode** that mirrors the bar, steppers and buttons for your thumb, and a
layout that works on a phone, tablet and a Mac window.

## Get TallyLift

TallyLift installs from files on the [GitHub Releases page](https://github.com/Mardzy/tallylift/releases): an APK for Android, an installer for Windows, an AppImage, `.deb` or `.rpm` for Linux, and a dmg for Macs. So far there are only testing builds (marked Pre-release), and no stable release. The Windows and Linux builds have not been run on a real machine yet. The Mac app is not notarized by Apple (no paid developer account), so macOS asks you to approve it once: [how](docs/install.md#install-a-mac-dmg-by-hand). The Windows installer is unsigned too, so Windows shows a warning that is expected: [what to click](docs/install.md#the-windows-warning-is-expected).

- [How to install and update TallyLift](docs/install.md): [Android](docs/install.md#install-by-hand) (update by hand or let Obtainium do it), [Windows](docs/install.md#install-on-windows), [Linux](docs/install.md#install-on-linux) and [the planned Homebrew install for Macs](docs/install.md#install-on-a-mac-with-homebrew).
- [Your first week with TallyLift](docs/using.md): from the first screen to a logged workout.
- [Set up GitHub sync with a private repository](docs/sync-setup.md): a backup that outlives the phone.

## Privacy

Your data stays in files on your device. Nothing is sent anywhere unless you turn on GitHub sync, use the AI coach with your own key, or check for and install updates. [Read what leaves your device](docs/privacy.md).

## Disclaimer

TallyLift is not medical or professional advice, and you lift at your own risk. [Read the full disclaimer](docs/disclaimer.md).

## Licence

TallyLift is released under the [MIT licence](LICENSE).

---

Building or contributing? Start with the [developer guide](docs/development.md). The [component and design docs](https://mardzy.github.io/tallylift/) are published daily (the link works after the first publish).
