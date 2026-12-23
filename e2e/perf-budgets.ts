// The performance budgets (#312), in one place so the spec (the last describe of train.spec.ts) and
// docs/development.md agree. Each is the longest a screen may take on two years of data (scripts/make-big-sample.ts)
// with Chromium's CPU slowed down CPU_SLOWDOWN times, from the tap to the screen being there. They are about 2.5 times
// the quiet measurement, because this test runs on every full CI run and on main, where a busy runner must not turn
// main red: they catch an order-of-magnitude regression (a screen that suddenly reads everything twice), not a small
// one. The quiet measurement is beside each. A budget only goes down, when a fix lands.

/** How many times slower than the CI runner the CPU is: a mid-range phone. */
export const CPU_SLOWDOWN = 4;

export const BUDGET_MS = {
  /** Reload the page on Train. Measured 4.6 to 5.5 s; the same page on a two-week folder takes 2.8 to 4.3 s. */
  coldStart: 13000,
  /** Tap Results: the newest three months and four reviews, the rest on request. Measured 0.7 to 1.1 s (0.5 to 1 s on a two-week folder), budget 3 to 5 times that for a busy runner; it was 2.2 to 3 s with a row for every day. */
  results: 3500,
  /** Open the oldest logged day from its link. Measured 0.5 to 1.1 s. */
  oldDay: 3000,
  /** Tap More, then Exercises. Measured 0.8 to 2.1 s. */
  library: 5000,
} as const;
