import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";
import { FULL_SIZE, SIZES } from "./e2e/visual/sizes";

// Two projects against the browser demo's sample data:
// - e2e: the real UI in Chromium at phone width (behaviour). One spec per silo, tagged (@train, @shell, ...).
// - visual-<size>: screenshots compared with the baselines in e2e/visual/__screenshots__/<size>/ (looks), one
//   project per form factor in e2e/visual/sizes.ts. No retries, so a flaky screenshot fails loudly instead of
//   passing on its second try. In CI a missing baseline fails instead of being written: baselines come only from
//   the "update screenshots" workflow.
// The visual projects also screenshot the Storybook stories (e2e/visual/stories.visual.ts) when storybook-static exists.
// Neither covers the Tauri/Android shell (file picker, fs plugin, WebView): see README.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:5173", viewport: { width: 390, height: 800 }, hasTouch: true, locale: "en-GB", timezoneId: "Europe/London", trace: "off" },
  updateSnapshots: process.env.CI ? "none" : "missing",
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", threshold: 0.02, maxDiffPixelRatio: 0.001 } },
  projects: [
    { name: "e2e", testMatch: /.*\.spec\.ts/ },
    ...Object.entries(SIZES).map(([size, viewport]) => ({
      name: `visual-${size}`,
      testDir: "e2e/visual",
      testMatch: /.*\.visual\.ts/,
      retries: 0,
      snapshotPathTemplate: `{testDir}/__screenshots__/${size}/{arg}{ext}`,
      use: { viewport },
      // Phone portrait takes every screen; the other sizes only the key ones (see e2e/visual/screens.visual.ts).
      ...(size === FULL_SIZE ? {} : { grep: /@key/ }),
    })),
  ],
  webServer: [
    { command: "pnpm dev", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
    // The Storybook build (`pnpm build-storybook`) that e2e/visual/stories.visual.ts screenshots. Served only when it
    // was built, so the e2e and screens jobs need no Storybook.
    ...(existsSync("storybook-static/index.json")
      ? [{ command: "pnpm exec vite preview --outDir storybook-static --port 6006 --strictPort", url: "http://localhost:6006", reuseExistingServer: !process.env.CI }]
      : []),
  ],
});
