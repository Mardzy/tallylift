import { defineConfig } from "@playwright/test";

// Two projects against the browser demo's sample data:
// - e2e: the real UI in Chromium at phone width (behaviour). One spec per silo, tagged (@train, @shell, ...).
// - visual: screenshots compared with the baselines in e2e/visual/__screenshots__ (looks). No retries,
//   so a flaky screenshot fails loudly instead of passing on its second try.
// Neither covers the Tauri/Android shell (file picker, fs plugin, WebView): see README.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:5173", viewport: { width: 390, height: 800 }, hasTouch: true, locale: "en-GB", timezoneId: "Europe/London", trace: "off" },
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", maxDiffPixelRatio: 0.001 } },
  projects: [
    { name: "e2e", testMatch: /.*\.spec\.ts/ },
    { name: "visual", testDir: "e2e/visual", testMatch: /.*\.visual\.ts/, retries: 0, use: { viewport: { width: 360, height: 740 } } },
  ],
  webServer: { command: "pnpm dev", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
});
