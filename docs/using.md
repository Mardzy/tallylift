# Using TallyLift: your first week

You have [installed the app](install.md). This page takes you from the first screen to a logged workout, and then to the
things you set up once: syncing, the AI coach and backups. Every button name below is what you see in the app.

The bottom bar has three places: **Train** (today), **Results** (everything you have logged) and **More** (everything else).

<p>
  <img src="images/train.png" alt="Train: today's session, with last time's sets and today's targets" width="30%">
  <img src="images/splits.png" alt="Splits: the active split, its rotation and sessions" width="30%">
</p>

## 1. The first screen: how do you want to start?

The first time you open the app it asks **How do you want to start?** and says you can change everything later. Pick one:

- **Build my split.** Answer a few questions and the app builds a split for you. If you are not sure, choose
  **I'm not sure yet** and it starts you on full body. Or tap **View popular workout splits** to read about the common
  ones first. You can leave at any step and come back.
- **Try with sample data.** Shows the app filled with made-up training history, so you can look around. Nothing in it is
  yours. When you are done, **More > Settings > Data > Stop using sample data** takes you back to this screen, and
  **Reset sample data** puts the sample days back as they were.
- **Start empty.** Opens the app with nothing in it.
- **Restore from a backup.** Brings back a zip you saved with **Export my data**.
- **Sync with GitHub.** For when your training files already live in a GitHub repository (see [step 6](#6-keep-a-copy-github-sync-and-backup)).

A split is your plan: a few **sessions** (say Push, Pull, Legs), each with exercises, sets and reps. The **rotation** is
the order the sessions come round. Starting weights from the builder are placeholders: change them as you log.

## 2. Log your first set

On **Train** you see today's session and the one **Up next**. If it shows **Start** and the session name, tap that.

1. Open an exercise. Each set shows **Last** (what you did last time) next to **Today** (the target).
2. Set the **Weight** and **Reps** with the plus and minus buttons, or type them. Weight can be like `62.5`, or `BW+10`
   for bodyweight plus 10.
3. Tap **Log set 1**. Rest time starts. Do the same for set 2.
4. A set you got wrong: tap it, choose **✎ Edit** and **Update set**, or **Delete set**. Right after a delete there is an **Undo**.
5. To remember something (left and right reps, a drop set, a seat height), tap **Add note** under the exercise, or tap a
   logged set and **Add note** there. Next time you train it, the note shows as **Last time**.
6. When the exercise is finished, tap **Mark exercise done**. **Next:** takes you to the following one. When they are all
   done, the page says **Session complete**.

**Supersets.** To do two exercises back to back, open the first and tap **Superset with next**. After a set you are
taken to the partner, and the rest time starts once you have done both. **Remove from superset** undoes it. This is for
today only; to make it every time, edit the exercise in your split and turn on **Superset with next**.

If your split has progression rules (the coach plugin writes them), they are on the screen under **Rules**.

**Did a different workout?** The **More actions** menu on Train has **Do a different session** (the rotation carries on
from the one you choose) and **Log a workout** (a one-off workout for today that leaves your split alone; you can save it
as a session afterwards). **More > Quick add** logs a single set on any day.

## 3. Find past days

**Results** lists every logged day, newest first, in months. Tap a day to see its sets in the same view as today. Tap
**Show earlier months** for older ones. Until you have logged something it says **Nothing logged yet**.

## 4. Change your split

**More > Splits** shows your active split, its rotation and its sessions.

- Tap a session to **Edit session**, **Add exercise**, reorder, or remove. Removing and deleting have an **Undo** right after.
- **Edit split** renames it and changes the session order.
- **Pause this split** or **End this split** keeps all your history; Train just stops planning from it.
- **Start a new split** (or **Build my split**) moves the current one to **Saved splits**. **Use this split** brings one back.

**More > Exercises** is a searchable library, and **More > Profile** holds your bodyweight and measurements
(**Add bodyweight**, **Add measurements**). **More > Settings** has the theme, **Units** (metric or imperial) and
**Left-handed mode**, which moves the controls to where your thumb is.

## 5. The AI coach (optional)

The **AI** button, or **More > AI coach**, opens a chat where you say what you did: "50 for 10, then 50 for 7",
"weighed 82.4 today", "start push day", "what did I lift last Push day?". Everything else in TallyLift works without it,
and offline.

- **You bring your own key.** The AI coach is Claude, called with your own Anthropic API key. You pay Anthropic for each
  message, pay as you go from prepaid credits. It is not part of a Claude Pro or Max subscription.
- **To get a key:** tap **More > AI coach > Set up the AI coach**. On the key form, **How to get one** explains it: make a Claude Console account,
  add credits, create an API key and copy it. Paste it into **Anthropic API key** and tap **Check and save**. Set a
  monthly spend limit in the Console so it cannot cost more than you expect.
- **Your key stays on this device** (in the phone's protected key storage, the Android Keystore). It is never written to your data folder or sent to
  GitHub, and it is sent only to Anthropic.
- **What it sends.** Your messages go to Anthropic with what it looks up to answer them: sets and notes, splits, and, when needed, your profile (birth date, height, goals), bodyweight, measurements and weekly reviews. Do not type anything you do not want Anthropic to receive. The full list is
  under **More > About > What leaves your device**.
- **It asks before big changes.** Numbers you type are saved straight away, with **Undo**. Changes to your split and
  anything it deletes wait until you tap to confirm.

The AI coach is separate from the coach plugin that writes your program and weekly reviews.

## 6. Keep a copy: GitHub sync and backup

Your files are plain markdown, stored on your device. On a phone, **uninstalling the app deletes them**, so set up a
copy early. Where they are kept: [Android](install.md#before-you-start-connect-github-sync),
[Windows](install.md#where-your-data-is) and [Linux](install.md#where-your-data-is-1).

- **GitHub sync** keeps your files in a private GitHub repository. Start it with **Sync with GitHub** on the first screen,
  or later with **More > GitHub sync**, and follow [the sync setup guide](sync-setup.md). The same screen says
  **Everything is synced.** when it is up to date, and **Sync now** forces it. If the same lines changed on two devices
  you get **Keep mine** or **Keep GitHub's**: pick a copy.
- **Export my data** (**More > Settings > Data**) saves everything in your data folder as one zip, a backup you can open
  on any computer. Closing the save screen saves nothing. Your GitHub token and Anthropic key are never put in the zip;
  if any file is left out, the app lists it. More: [Back up without GitHub](install.md#back-up-without-github).
- **Restore from a backup** (**More > Settings > Data**, or the first screen) loads such a zip. It asks first: files that
  differ are replaced with the backup's copy, and files that aren't in the backup are kept (sample data is removed). It
  names the days that would lose something you logged that isn't in the backup. Choose the zip exactly as it was saved; one you unzipped and zipped again is refused. With GitHub sync connected, the restored files are sent to the
  repository at the next sync.

## 7. Updating

Updating keeps your data. The steps, including Obtainium for automatic updates, are in [the install guide](install.md).
**More > About > Check for updates** tells you if a newer version exists; it installs nothing.

## If something looks wrong

- The app opened on the first screen after an update: see "My data is gone after an update" in
  [the install guide's troubleshooting](install.md#troubleshooting).
- A sync says a file needs your choice: open **More > GitHub sync** and pick a copy.
- The AI coach says your key was not accepted: **More > AI coach > Replace key**, and copy it again from the Console.
