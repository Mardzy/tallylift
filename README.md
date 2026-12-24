# TallyLift

**Log sets fast. Your data stays yours.**

TallyLift is a training log that gets out of your way. Open it in the gym, see what you did last time and what to hit
today, tap in your set, and get on with the next one. It runs on Android and Mac, works offline, and needs
no account.

[**Get TallyLift**](#get-tallylift)

<p>
  <img src="docs/images/train.png" alt="Train: today's session, with last time's sets and today's targets" width="23%">
  <img src="docs/images/results-dark-left.png" alt="Results: every logged day, in dark mode, left-handed" width="23%">
  <img src="docs/images/splits.png" alt="Splits: the active split, its rotation and sessions" width="23%">
  <img src="docs/images/exercises.png" alt="The exercise library with search and filters" width="23%">
</p>

## Why you'll like it

- **Built for the set you're in.** Train shows last time's weight and reps beside today's target for every set. Log it,
  fix it, or delete it in a tap, and mark the exercise done.
- **A split that fits your week.** Answer a few questions and a wizard builds one, or write your own: sessions, their
  rotation, and a quick way to log a workout you did off-plan.
- **See how far you've come.** Every past day opens in the same view as today, so a month-old session is as easy to read
  as this morning's.
- **A searchable exercise library.** Find exercises by name, alias, equipment or muscle.
- **Your body, tracked.** Bodyweight and measurements over time, in metric or imperial.
- **An AI coach, if you want one.** Say "80 for 8" or "start push day" in a chat. It uses your own Anthropic key,
  changes your files only through the same commands the screens use, and asks before it changes a split or deletes anything.
- **Made for one thumb.** Dark mode and a left-handed mode that moves the controls to where your thumb is.
- **Your files, not ours.** Workouts are plain markdown in a folder you pick (desktop) or in app storage (Android). No
  account, no server, and you can export everything as one zip. Open them in any text editor, or let your coach read them.

## Get TallyLift

TallyLift installs on Android from a file on the GitHub Releases page. The first release is coming soon, so that page is empty for now. There is no Mac download yet; a Homebrew install for Macs is planned. The Mac app is not notarized by Apple (no paid developer account), so macOS asks you to approve it once: [how](docs/install.md#install-a-mac-dmg-by-hand).

- [How to install and update TallyLift](docs/install.md): install it once, then update by hand or let Obtainium do it. Mac users: [the planned Homebrew install](docs/install.md#install-on-a-mac-with-homebrew).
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
