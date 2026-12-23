// Every form factor the visual test runs at. One Playwright project per size ("visual-<name>"), with its
// baselines in e2e/visual/__screenshots__/<name>/. The "update screenshots" workflow reads the names from here (scripts/screenshot-sizes.ts); the
// visual job's matrix in .github/workflows/check.yml lists them by hand (test/visual-sizes.test.ts checks it matches).
export const SIZES = {
  phone: { width: 360, height: 740 },
  'phone-landscape': { width: 740, height: 360 },
  tablet: { width: 820, height: 1180 },
  'tablet-landscape': { width: 1180, height: 820 },
  laptop: { width: 1280, height: 800 },
  desktop: { width: 1440, height: 900 },
  wide: { width: 1920, height: 1080 },
} as const;

export type Size = keyof typeof SIZES;

/** The size that screenshots every screen and state. The others screenshot only the key screens. */
export const FULL_SIZE: Size = 'phone';
