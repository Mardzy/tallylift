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
