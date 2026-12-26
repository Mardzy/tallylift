export const strings = {
  title: 'About',
  back: 'Back',
  credits: 'Credits',
  appName: 'TallyLift',
  appText:
    'A training log that keeps your data in plain files. TallyLift is open source under the MIT licence. It is an independent project, not made, endorsed or supported by Anthropic, GitHub or Google. Claude is a trademark of Anthropic; GitHub is a trademark of GitHub, Inc.; Android is a trademark of Google LLC. It includes software from other projects; their licences are linked from Open-source licences.',
  version: ({ version }: { version: string }) => `Version ${version}`,
  issues: 'Report a problem or ask a question',
  issuesText:
    "Opens the project's Issues page on GitHub. Issues are public: do not post personal data, tokens or keys.",
  inspired: 'Inspired by TylerPath',
  inspiredText: "Tyler Path's training inspired this setup",
};

export const updateStrings = {
  row: 'Check for updates',
  rowText: 'Looks up the newest release on GitHub. Nothing is installed until you choose to.',
  checking: 'Checking…',
  latest: ({ version }: { version: string }) => `You have the latest version (${version})`,
  available: ({ version }: { version: string }) => `Version ${version} is available`,
  openRelease: 'Open release page',
  install: 'Install and restart',
  installing: 'Installing…',
  installOffline: "Couldn't download the update. Check your connection and try again; nothing was changed.",
  installFailed:
    "The update couldn't be installed, so nothing was changed. Try again later, or download it from the release page.",
  installNone:
    'The update file for this version is not published yet. Try again in a few minutes, or download it from the release page.',
  installRestart: 'The update is installed. Close TallyLift and open it again to use the new version.',
  offline: "Couldn't reach GitHub. Check your connection and try again; nothing was changed.",
  rateLimited: 'GitHub is limiting requests from this network right now. Try again in a few minutes.',
  failed: "GitHub's answer couldn't be read, so it isn't known whether there is a newer version. Try again later.",
};

export const privacy = {
  title: 'What leaves your device',
  sections: {
    files: {
      heading: 'Your data stays in files',
      text: 'Your workouts, splits and measurements are plain files on your device, or in the folder you pick. Nothing is sent anywhere unless you turn on one of the two features below, or use Check for updates, Update now or Install and restart (see App updates below). Like any web request, those services can see your IP address and device type.',
    },
    github: {
      heading: 'GitHub sync',
      text: "If you turn on GitHub sync, TallyLift sends your training files, including your profile, bodyweight and measurements, to the GitHub repository you choose, and reads them back. Use a private repository. Anyone who can see the repository can see your data, and GitHub keeps every earlier version in the repository's history, so deleting something in TallyLift does not remove it from GitHub. The token you give TallyLift can read and change that repository, and any other repository you let it reach, so limit it to that one repository if you can. GitHub is a separate company and holds your files under your own account and its terms.",
    },
    coach: {
      heading: 'AI coach',
      text: "If you add your own Anthropic key and use the AI coach, TallyLift sends your messages to Anthropic, together with what the coach looks up to answer them: your logged sets and notes, splits and exercises, and, when it needs them, your profile (birth date, age, height, goals), bodyweight and body measurements, and weekly reviews. Do not type anything you do not want Anthropic to receive. Anthropic is a separate company: it handles this under your account and its own terms and privacy policy, including how long it keeps it. The conversation is not saved in TallyLift once you close the app. You pay Anthropic with your own key. Without a key nothing is sent. Your key is sent to Anthropic only to use the AI coach. On Android, the mic button in the AI coach uses your phone's own speech recognition. TallyLift does not record, keep or send the sound: Android's recognizer turns it into text, on the phone when it can and otherwise through the speech service your phone uses (usually Google's), under your phone's own settings and terms. The text lands in the message box and goes to Anthropic only if you press Send.",
    },
    updates: {
      heading: 'App updates',
      text: "Check for updates asks GitHub for the list of this project's releases. It is a public list: TallyLift sends no login and nothing from your phone, no training data, keys or tokens. If GitHub sync is on, TallyLift also asks as part of a sync, at most once a day, at the same GitHub address that sync uses, and shows \"Update available\" in More if there is a newer version. It never checks on a timer of its own, and without sync it never checks by itself. This is on by default; you can turn it off in More > Settings. On Android, Update now downloads the new version of TallyLift from this project's releases on github.com and GitHub's own file servers, checks that it is the same app, newer than yours and signed with the same key, and hands it to Android to install. Android asks you to confirm. If GitHub sync is on, TallyLift first tries to send your waiting changes to your sync repository, for up to 15 seconds, so a copy exists off your phone. On a Mac, on Windows and in the Linux AppImage, Install and restart downloads the new version from this project's releases on github.com and GitHub's own file servers, checks its signature against the key built into TallyLift, installs it and restarts the app. TallyLift only downloads when you tap Update now or Install and restart, never in the background. No training data, keys or tokens are sent to download an update. TallyLift has no analytics. GitHub can see your IP address and device type, as with any web request or download.",
    },
    secrets: {
      heading: 'Your token and key',
      text: "Your GitHub token and Anthropic key are kept in your device's protected key storage: the Android Keystore on Android, the Keychain on a Mac, Credential Manager on Windows, or the Secret Service (GNOME Keyring or KWallet) on Linux. If a Linux computer has none running, TallyLift says so and saves nothing. They are not put in your training files, your export, or your sync repository. The key is sent to Anthropic, and the token to GitHub, only to use those services. Remove them any time in More. No storage is perfectly safe: if you think a key has leaked, delete it at Anthropic or GitHub as well.",
    },
    tracking: {
      heading: 'No analytics, no account',
      text: 'TallyLift has no account, no server of its own, and no analytics or tracking.',
    },
  },
};

/** PROPOSED wording for the Android "Update now" button (#527); Paul approves before merge. */
export const androidUpdateStrings = {
  update: 'Update now',
  downloading: 'Downloading…',
  downloadingOf: ({ received, total }: { received: string; total: string }) => `Downloading ${received} of ${total} MB`,
  verifying: 'Checking the file…',
  syncing: 'Sending your latest changes to GitHub first…',
  installing: 'Waiting for Android…',
  progressLabel: 'Download progress',
  done: 'Update installed',
  openSettings: 'Open settings',
  permission:
    'Android needs your permission first. Open settings, switch on "Allow from this source" for TallyLift, then come back and tap Update now.',
  offline: "Couldn't download the update. Check your connection and try again; nothing was changed.",
  unpublished:
    'The update file for this version is not published yet. Try again in a few minutes, or download it from the release page.',
  tooLarge: 'The update file is larger than expected, so it was not installed. Download it from the release page.',
  busy: 'An update is already in progress. Wait for it to finish.',
  cancelled: 'The update was not installed. Tap Update now to try again.',
  notNewer: 'You already have this version or a newer one, so nothing was installed.',
  wrongSigner:
    "This update is signed with a different key than the app on your phone, so Android won't install it over the app. Nothing was changed. The release page explains what to do.",
  unverified:
    "The update file didn't pass TallyLift's checks, so nothing was installed. Download it from the release page.",
  failed:
    "The update couldn't be installed, so nothing was changed. Try again later, or download it from the release page.",
};
