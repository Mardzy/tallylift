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

This text is also in the app, under More > About > What leaves your device.

**Your data stays in files.** Your workouts, splits and measurements are plain files on your device, or in the folder you pick. Nothing is sent anywhere unless you turn on one of the two features below, or use Check for updates, Update now or Install and restart (see App updates below). Like any web request, those services can see your IP address and device type.

**GitHub sync.** If you turn on GitHub sync, TallyLift sends your training files, including your profile, bodyweight and measurements, to the GitHub repository you choose, and reads them back. Use a private repository. Anyone who can see the repository can see your data, and GitHub keeps every earlier version in the repository's history, so deleting something in TallyLift does not remove it from GitHub. The token you give TallyLift can read and change that repository; make it for that one repository only. GitHub is a separate company and holds your files under your own account and its terms.

**AI coach.** If you add your own Anthropic key and use the AI coach, TallyLift sends your messages to Anthropic, together with what the coach looks up to answer them: your logged sets and notes, splits and exercises, and, when it needs them, your profile (birth date, age, height, goals), bodyweight and body measurements, and weekly reviews. Do not type anything you do not want Anthropic to receive. Anthropic is a separate company: it handles this under your account and its own terms and privacy policy, including how long it keeps it. The conversation is not saved in TallyLift once you close the app. You pay Anthropic with your own key. Without a key nothing is sent. Your key is sent to Anthropic only to use the AI coach.

**App updates.** Check for updates asks GitHub for the list of this project's releases. It is a public list: TallyLift sends no login and nothing from your phone, no training data, keys or tokens. If GitHub sync is on, TallyLift also asks as part of a sync, at most once a day, at the same GitHub address that sync uses, and shows "Update available" in More if there is a newer version. It never checks on a timer of its own, and without sync it never checks by itself. This is on by default; you can turn it off in More > Settings. On Android, Update now downloads the new version of TallyLift from this project's releases on github.com and GitHub's own file servers, checks that it is the same app, newer than yours and signed with the same key, and hands it to Android to install. Android asks you to confirm. If GitHub sync is on, TallyLift first tries to send your waiting changes to your sync repository, for up to 15 seconds, so a copy exists off your phone. On a Mac, Install and restart downloads the new version from this project's releases on github.com and GitHub's own file servers, checks its signature against the key built into TallyLift, installs it and restarts the app. TallyLift only downloads when you tap Update now or Install and restart, never in the background. No training data, keys or tokens are sent to download an update. TallyLift has no analytics. GitHub can see your IP address and device type, as with any web request or download.

**Your token and key.** Your GitHub token and Anthropic key are kept in Android's protected key storage (the Android Keystore), or the macOS Keychain on a Mac. They are not put in your training files, your export, or your sync repository. The key is sent to Anthropic, and the token to GitHub, only to use those services. Remove them any time in More. No storage is perfectly safe: if you think a key has leaked, delete it at Anthropic or GitHub as well.

**No analytics, no account.** TallyLift has no account, no server of its own, and no analytics or tracking.

## Disclaimer

This text is also in the app, under More > About > Health and safety.

**Not medical or professional advice.** TallyLift and everything it shows you, including suggested weights, reps, splits, plans and progress notes, are for general information and record keeping. They are not medical, health, nutrition or professional coaching advice, and they don't replace a qualified professional who knows you.

**Talk to a doctor first.** Check with a doctor or other qualified health professional before you start a new exercise program or change your training, especially if you have a medical condition or injury, are pregnant, or take medication.

**Listen to your body.** Stop right away and get medical help if you feel pain, chest pain or tightness, dizziness, faintness or shortness of breath. If you feel unwell, call your local emergency number. If you have recently had surgery or an injury, ask a professional before you lift. Warm up, use good technique, use a spotter or safety equipment for heavy lifts, and don't lift beyond your ability.

**Your choices, your risk.** Exercise carries a risk of injury. You decide what you lift and how, and you use TallyLift and follow any suggestion in it at your own risk.

**The AI coach can be wrong.** The AI coach is an AI model. It can misunderstand you, make mistakes, or suggest something that is wrong or unsafe for you. It is not a doctor or physiotherapist and does not know your health or injuries. Check what it logs, changes or deletes, and check any weight or plan it suggests before you lift. Most changes can be undone with Undo, but not every one can.

**No guarantees.** TallyLift is provided "as is". TallyLift doesn't promise any result, or that its numbers (suggested loads, calculations, unit conversions) are correct or that it is free of errors. Check the numbers before you load the bar.

**Limit of liability.** TallyLift is free and is provided "as is" and "as available", without warranties of any kind. To the extent the law allows, TallyLift's maker and contributors are not liable for any injury, loss, damage or cost that comes from using the app, acting on what it shows, or using the AI coach. Nothing here limits liability that cannot legally be limited, including for death or personal injury caused by intent or negligence, or any rights you have as a consumer. If a part of this text is not allowed where you live, the rest still applies. The MIT licence covers the source code.

**Your data and backups.** TallyLift keeps your training data in plain files. On Android they are in the app's own storage, which TallyLift does not back up anywhere: uninstalling the app or clearing its data deletes them. Keep your own backup, with GitHub sync or Export my data. An export is a zip you can open on any computer; TallyLift cannot import it back yet. The maker of TallyLift has no copy of your data and cannot recover or delete it for you. To delete everything, delete the app's data, delete your GitHub repository (or its history), and, if you used the AI coach, delete your data at Anthropic under its rules.

**Who it is for.** TallyLift is for adults (18 and over). It records health-related information such as bodyweight, and the AI coach needs your own account with a paid service. It is not designed for children.

**Who makes TallyLift.** TallyLift is a free, open-source project by its maintainers and contributors. Report a problem or ask a question on the project's Issues page on GitHub (the row under Credits in About opens it). Issues are public: do not post personal data, tokens or keys there. To report a security problem privately, use the Report a vulnerability button on the repository's Security tab.

**Changes.** This text may change. When a change affects your rights or risks, TallyLift asks you to read it and agree again.

## Licence

TallyLift is released under the [MIT licence](LICENSE).

---

Building or contributing? Start with the [developer guide](docs/development.md). The [component and design docs](https://mardzy.github.io/tallylift/) are published daily (the link works after the first publish).
