import type { MoreGroupId, MoreItemId } from './moreItems';

export const strings = {
  title: 'More',
  /** The GitHub sync row's second line while files wait for a choice: "1 file needs your choice". */
  needsChoice: (count: number) => `${count} ${count === 1 ? 'file needs' : 'files need'} your choice`,
  /** The row shown while a newer release is known: its title, and its second line with the version. */
  update: {
    title: 'Update available',
    secondary: ({ version }: { version: string }) => `Version ${version} is out. Tap to see it on GitHub.`,
  },
  groups: {
    you: 'You',
    training: 'Training',
    app: 'App',
  } satisfies Record<MoreGroupId, string>,
  items: {
    profile: { title: 'Profile', secondary: 'You, your bodyweight and data folder' },
    quickAdd: { title: 'Quick add', secondary: 'Log a set on any day' },
    splits: { title: 'Splits', secondary: 'Your sessions and their exercises' },
    exercises: { title: 'Exercises', secondary: 'Search and edit the library' },
    settings: { title: 'Settings', secondary: 'Theme, units and left-handed mode' },
    githubSync: { title: 'GitHub sync', secondary: 'Back up and share your log through GitHub' },
    aiCoach: { title: 'AI coach', secondary: 'Log and change things by typing' },
    about: { title: 'About', secondary: 'Data sources and thanks' },
    flagExample: { title: 'Flag example', secondary: 'Shown only while its feature flag is on' },
  } satisfies Record<MoreItemId, { title: string; secondary: string }>,
};
