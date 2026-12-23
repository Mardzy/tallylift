export const strings = {
  title: 'About',
  back: 'Back',
  credits: 'Credits',
  appName: 'TallyLift',
  appText:
    'A training log that keeps your data in plain files. Credits for the exercise data sources will be listed here once the exercise library is imported.',
  version: ({ version }: { version: string }) => `Version ${version}`,
  inspired: 'Inspired by TylerPath',
  inspiredText: "Tyler Path's training inspired this setup",
};

export const updateStrings = {
  row: 'Check for updates',
  rowText: 'Looks up the newest release on GitHub. Nothing is installed.',
  checking: 'Checking…',
  latest: ({ version }: { version: string }) => `You have the latest version (${version})`,
  available: ({ version }: { version: string }) => `Version ${version} is available`,
  openRelease: 'Open release page',
  offline: "Couldn't reach GitHub. Check your connection and try again; nothing was changed.",
  rateLimited: 'GitHub is limiting requests from this network right now. Try again in a few minutes.',
  failed: "GitHub's answer couldn't be read, so it isn't known whether there is a newer version. Try again later.",
};

export const privacy = {
  title: 'What leaves your device',
  sections: {
    files: {
      heading: 'Your data stays in files',
      text: 'Your workouts, splits and measurements are plain files on your device, or in the folder you pick. Nothing is sent anywhere unless you turn on one of the two features below, or tap Check for updates, which only asks GitHub for the list of releases.',
    },
    github: {
      heading: 'GitHub sync',
      text: 'If you turn on GitHub sync, TallyLift sends your training files to the GitHub repository you choose, and reads them back from it. Apart from that update check, it talks to nobody else.',
    },
    coach: {
      heading: 'AI coach',
      text: 'If you add your own Anthropic key and use the AI coach, TallyLift sends your messages, and the training data its tools read to answer them, to Anthropic. You pay Anthropic with your own key. Without a key nothing is sent.',
    },
    secrets: {
      heading: 'Your token and key',
      text: 'Your GitHub token and Anthropic key are kept in the secure storage of your device. They are never written into your training files or the sync repository.',
    },
    tracking: {
      heading: 'No analytics, no account',
      text: 'TallyLift has no account, no server of its own, and no analytics or tracking.',
    },
  },
};
