import type { Tab } from '../../routes';

const appName = 'TallyLift';

export const strings = {
  /** The navigation landmark's name; the e2e specs find the bar, rail and sidebar by it. */
  navLabel: 'Main',
  back: 'Back',
  /** The app's name in the browser tab: alone before a screen has a heading, after it as "Settings - TallyLift". */
  appName,
  /** A tab title: the screen's heading, then the app's name. */
  tabTitle: (screen: string) => `${screen} - ${appName}`,
  destinations: {
    today: 'Train',
    history: 'Results',
    more: 'More',
  } satisfies Record<Tab, string>,
  folder: {
    title: 'Data folder',
    heading: "Can't open your data",
    notCoach: "This isn't a coach data folder: it has no .coach.json file.",
    unreadable: (reason: string) => `Couldn't read this data folder: ${reason}`,
    someFailed: "Some of your data couldn't be read.",
    change: 'Change data folder',
    pickedNotCoach:
      "That isn't a coach data folder: it has no .coach.json file. Pick the folder that holds .coach.json and athletes.",
  },
};
