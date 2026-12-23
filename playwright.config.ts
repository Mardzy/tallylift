import { defineConfig } from '@playwright/test';
import { FULL_SIZE, SIZES } from './e2e/visual/sizes';

// Two projects against the browser demo's sample data:
// - e2e: the real UI in Chromium at phone width (behaviour). One spec per silo, tagged (@train, @shell, ...).
// - visual-<size>: screenshots compared with the baselines in e2e/visual/__screenshots__/<size>/ (looks), one
//   project per form factor in e2e/visual/sizes.ts. No retries, so a flaky screenshot fails loudly instead of
//   passing on its second try. In CI a missing baseline fails instead of being written: baselines come only from
//   the "update screenshots" workflow.
// Neither covers the Tauri/Android shell (file picker, fs plugin, WebView): see README.
// E2E_BASE_URL runs the specs against an already deployed build (e.g. a per-PR preview) instead of the local dev
// server: it becomes the baseURL and no webServer starts. Unset, nothing changes (dev server on port 5173).
const LOCAL_URL = 'http://localhost:5173';
const baseURL = process.env.E2E_BASE_URL || LOCAL_URL;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    viewport: { width: 390, height: 800 },
    hasTouch: true,
    locale: 'en-GB',
    timezoneId: 'Europe/London',
    trace: 'off',
  },
  updateSnapshots: process.env.CI ? 'none' : 'missing',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      threshold: 0.02,
      maxDiffPixelRatio: 0.001,
    },
  },
  projects: [
    { name: 'e2e', testMatch: /.*\.spec\.ts/, testIgnore: /a11y\// },
    // Accessibility: axe on every screen the visual spec opens, at phone size. Run by `pnpm a11y`, not by `pnpm e2e`.
    {
      name: 'a11y',
      testDir: 'e2e/a11y',
      testMatch: /.*\.spec\.ts/,
      retries: 0,
      timeout: 60_000,
      use: { viewport: SIZES.phone },
    },
    ...Object.entries(SIZES).map(([size, viewport]) => ({
      name: `visual-${size}`,
      testDir: 'e2e/visual',
      testMatch: /.*\.visual\.ts/,
      retries: 0,
      snapshotPathTemplate: `{testDir}/__screenshots__/${size}/{arg}{ext}`,
      use: { viewport },
      // Phone portrait takes every screen; the other sizes only the key ones (see e2e/visual/screens.visual.ts).
      ...(size === FULL_SIZE ? {} : { grep: /@key/ }),
    })),
  ],
  ...(process.env.E2E_BASE_URL
    ? {}
    : { webServer: { command: 'pnpm dev', url: LOCAL_URL, reuseExistingServer: !process.env.CI } }),
});
