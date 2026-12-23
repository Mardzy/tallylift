// Accessibility problems that exist today and are not fixed yet, as `<rule> <screen> <mode>` with the reason and the
// work that removes it. The list only shrinks: a violation not listed fails `pnpm a11y`, and so does an entry that no
// longer fires ("remove it from known.ts"). Screens are the names in e2e/visual/screens.ts. Each rebuild under #41
// removes its screens' entries.
export const KNOWN: Record<string, string> = {
  // heading-order: a heading level skipped.
  'heading-order results-past-day dark-left': '#41',
  'heading-order results-past-day light': '#41',
  // label-content-name-mismatch: an aria-label that replaces the visible text (WCAG 2.5.3).
  // label-content-name-mismatch: the Edit set button's name leaves out the tick and the Edit hint it shows (Train rebuild).
  'label-content-name-mismatch results-past-day dark-left': '#41',
  'label-content-name-mismatch results-past-day light': '#41',
  'label-content-name-mismatch train-set-logged dark-left': '#41',
  'label-content-name-mismatch train-set-logged light': '#41',
};
