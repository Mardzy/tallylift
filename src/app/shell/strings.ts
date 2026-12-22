import type { Tab } from '../../routes';

export const strings = {
  /** The navigation landmark's name; the e2e specs find the bar, rail and sidebar by it. */
  navLabel: 'Main',
  back: 'Back',
  destinations: {
    today: 'Train',
    history: 'Results',
    more: 'More',
  } satisfies Record<Tab, string>,
};
