// Accessibility problems axe finds today, so `pnpm a11y` can fail on anything new. Each entry is a rule on a screen
// (both modes) and the issue that removes it. The list only shrinks: an entry that no longer fires fails the run
// ("remove it from known.ts"), so a fixed screen can't regress unnoticed.
// Screen names are the ones in e2e/visual/screens.ts (plus `welcome` and `start-choice`).
export type Known = {
  /** The axe rule id. */
  rule: string;
  /** Screens where it fires. */
  screens: string[];
  /** The issue whose change removes it. */
  issue: string;
  /** Why it fires, for whoever removes it. */
  why: string;
  /** Only these modes, when it fires in one (a contrast failure of the dark theme). Empty: both. */
  modes?: string[];
};

export const KNOWN: Known[] = [
  {
    rule: 'label-content-name-mismatch',
    screens: [
      'about',
      'bar-more-active',
      'exercises',
      'exercises-filter-sheet',
      'new-split',
      'results',
      'results-past-day',
      'results-review',
      'splits',
      'train-set-logged',
      'wizard-sessions',
    ],
    issue: '#41',
    why: 'an aria-label replaces the visible text: "Edit set 1" over the set\'s numbers (src/Workout.tsx), "Open review 2026-W50" (src/HistoryScreen.tsx), "Open 2026-12-11"',
  },
  {
    rule: 'heading-order',
    screens: ['bar', 'menu-open', 'results-past-day', 'train-complete', 'train-planned', 'train-set-logged'],
    issue: '#41',
    why: 'the exercise name is an h3 with no h2 above it',
  },
  {
    rule: 'page-has-heading-one',
    screens: ['train-up-next'],
    issue: '#41',
    why: 'no h1',
  },
];

/** The entries that cover this rule on this screen in this mode. */
export const knownFor = (screen: string, mode: string): Known[] =>
  KNOWN.filter(k => k.screens.includes(screen) && (!k.modes || k.modes.includes(mode)));
