// The performance budgets (#312), in one place so the spec and docs/development.md agree. Each is the longest a screen
// may take on two years of data (scripts/make-big-sample.ts) with Chromium's CPU slowed down CPU_SLOWDOWN times, from the
// tap to the screen being there. The numbers are today's measurements plus about 60% headroom for a busy CI runner; a
// budget only goes down, when a fix lands.

/** How many times slower than the CI runner the CPU is: a mid-range phone. */
export const CPU_SLOWDOWN = 4;

export const BUDGET_MS = {
  /** Reload the page on Train. Measured 4.6 to 5.5 s; the same page on a two-week folder takes 2.8 to 4.3 s. */
  coldStart: 9000,
  /** Tap Results, with a row for every logged day. Measured 1.6 to 3 s (0.5 to 1 s on a two-week folder). */
  results: 5000,
  /** Open the oldest logged day from its link. Measured 0.5 to 1.1 s. */
  oldDay: 2500,
  /** Tap More, then Exercises. Measured 0.8 to 2.1 s. */
  library: 4000,
} as const;
