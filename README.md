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

TallyLift installs on Android from a file on the GitHub Releases page. The first release is coming soon, so that page is empty for now. There is no Mac download yet.

- [How to install and update TallyLift](docs/install.md): install it once, then update by hand or let Obtainium do it.
- [Your first week with TallyLift](docs/using.md): from the first screen to a logged workout.

## Privacy

This text is also in the app, under More > About > What leaves your device.

**Your data stays in files.** Your workouts, splits and measurements are plain files on your device, or in the folder you pick. Nothing is sent anywhere unless you turn on one of the two features below, or tap Check for updates, which only asks GitHub for the list of releases.

**GitHub sync.** If you turn on GitHub sync, TallyLift sends your training files to the GitHub repository you choose, and reads them back from it. Apart from that update check, it talks to nobody else.

**AI coach.** If you add your own Anthropic key and use the AI coach, TallyLift sends your messages, and the training data its tools read to answer them, to Anthropic. You pay Anthropic with your own key. Without a key nothing is sent.

**Your token and key.** Your GitHub token and Anthropic key are kept in the secure storage of your device. They are never written into your training files or the sync repository.

**No analytics, no account.** TallyLift has no account, no server of its own, and no analytics or tracking.

## Disclaimer

This text is also in the app, under More > About > Health and safety.

**Not medical or professional advice.** TallyLift and everything it shows you, including suggested weights, reps, splits, plans and progress notes, are for general information and record keeping. They are not medical, health, nutrition or professional coaching advice, and they don't replace a qualified professional who knows you.

**Talk to a doctor first.** Check with a doctor or other qualified health professional before you start a new exercise program or change your training, especially if you have a medical condition or injury, are pregnant, or take medication.

**Listen to your body.** Stop right away and get medical help if you feel pain, chest pain or tightness, dizziness, faintness or shortness of breath. Warm up, use good technique, use a spotter or safety equipment for heavy lifts, and don't lift beyond your ability.

**Your choices, your risk.** Exercise carries a risk of injury. You decide what you lift and how, and you use TallyLift and follow any suggestion in it at your own risk.

**No guarantees.** TallyLift is provided "as is". We don't promise any result, or that its numbers (suggested loads, calculations, unit conversions) are correct or that it is free of errors. Check the numbers before you load the bar.

**Limit of liability.** To the fullest extent the law allows, the makers of TallyLift are not liable for any injury, loss or damage that comes from using the app or acting on what it shows.

**Your data.** Your training data stays in files you control (on your device or in your own GitHub repository). You're responsible for keeping a backup.

## Licence

TallyLift is released under the [MIT licence](LICENSE).

---

Building or contributing? Start with the [developer guide](docs/development.md). The [component and design docs](https://mardzy.github.io/tallylift/) are published daily (the link works after the first publish).
