// Accessibility problems that exist today and are not fixed yet, as `<rule> <screen> <mode>` with the reason and the
// work that removes it. The list only shrinks: a violation not listed fails `pnpm a11y`, and so does an entry that no
// longer fires ("remove it from known.ts"). Screens are the names in e2e/visual/screens.ts. Each rebuild under #41
// removes its screens' entries.
export const KNOWN: Record<string, string> = {
  // heading-order: a heading level skipped.
  'heading-order results-past-day dark-left': '#41',
  'heading-order results-past-day light': '#41',
  // label-content-name-mismatch: an aria-label that replaces the visible text (WCAG 2.5.3).
  'label-content-name-mismatch about dark-left': '#41',
  'label-content-name-mismatch about light': '#41',
  'label-content-name-mismatch bar-more-active dark-left': '#41',
  'label-content-name-mismatch bar-more-active light': '#41',
  'label-content-name-mismatch exercises dark-left': '#41',
  'label-content-name-mismatch exercises light': '#41',
  'label-content-name-mismatch more dark-left': '#41',
  'label-content-name-mismatch more light': '#41',
  'label-content-name-mismatch results dark-left': '#41',
  'label-content-name-mismatch results light': '#41',
  'label-content-name-mismatch results-past-day dark-left': '#41',
  'label-content-name-mismatch results-past-day light': '#41',
  'label-content-name-mismatch settings dark-left': '#41',
  'label-content-name-mismatch settings light': '#41',
  'label-content-name-mismatch splits dark-left': '#41',
  'label-content-name-mismatch splits light': '#41',
  'label-content-name-mismatch start-choice dark-left': '#41',
  'label-content-name-mismatch start-choice light': '#41',
  'label-content-name-mismatch train-set-logged dark-left': '#41',
  'label-content-name-mismatch train-set-logged light': '#41',
  // region: content outside a landmark.
  'region popular-splits dark-left': '#41',
  'region popular-splits light': '#41',
  'region session-form dark-left': '#41',
  'region session-form light': '#41',
  'region slot-form dark-left': '#41',
  'region slot-form light': '#41',
  'region split-session dark-left': '#41',
  'region split-session light': '#41',
  'region wizard dark-left': '#41',
  'region wizard light': '#41',
  'region wizard-check dark-left': '#41',
  'region wizard-check light': '#41',
  'region wizard-sessions dark-left': '#41',
  'region wizard-sessions light': '#41',
};
