import type { Tab } from '../../routes';

export const strings = {
  /** The navigation landmark's name; the e2e specs find the bar, rail and sidebar by it. */
  navLabel: 'Main',
  back: 'Back',
  /** The app's name in the browser tab: alone before a screen has a heading, after it as "Settings - TallyLift". */
  appName: 'TallyLift',
  /** A tab title: the screen's heading, then the app's name. */
  tabTitle: (screen: string) => `${screen} - TallyLift`,
  destinations: {
    today: 'Train',
    history: 'Results',
    more: 'More',
  } satisfies Record<Tab, string>,
};
