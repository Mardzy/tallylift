import { defineConfig } from "@playwright/test";

// E2E: the real UI in Chromium at phone width, against the browser demo's sample data.
// It cannot cover the Tauri/Android shell (file picker, fs plugin, WebView): see README.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:5173", viewport: { width: 390, height: 800 }, hasTouch: true, locale: "en-GB", trace: "off" },
  webServer: { command: "pnpm dev", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
});
