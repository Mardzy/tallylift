import type { MoreGroupId, MoreItemId } from './moreItems';

export const strings = {
  title: 'More',
  /** The GitHub sync row's second line while files wait for a choice: "1 file needs your choice". */
  needsChoice: (count: number) => `${count} ${count === 1 ? 'file needs' : 'files need'} your choice`,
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
    githubSync: { title: 'GitHub sync', secondary: 'Your data folder is a GitHub repository' },
    aiCoach: { title: 'AI coach', secondary: 'Log and change things by typing' },
    about: { title: 'About', secondary: 'Data sources and thanks' },
    flagExample: { title: 'Flag example', secondary: 'Shown only while its feature flag is on' },
  } satisfies Record<MoreItemId, { title: string; secondary: string }>,
};
