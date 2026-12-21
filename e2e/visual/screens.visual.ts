// Visual regression: one screenshot per screen, in light and in dark + left-handed, at every size in sizes.ts.
// Phone portrait takes every screen and state; the other sizes take the key screens (tagged @key, picked by the
// project's grep in playwright.config.ts), which between them use every layout and sheet style.
// Baselines live in e2e/visual/__screenshots__/<size>/ and are made on Linux in the Playwright Docker image
// (the "update screenshots" workflow), never on a Mac: font rendering differs between systems.
import { expect, test } from "@playwright/test";
import { MODES, NOW, SHOTS, openShot, openStartChoice, openWelcome, tags } from "./screens";

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript((s) => localStorage.setItem("tallylift.settings", JSON.stringify(s)), settings);
    });

    test(`welcome ${mode}`, { tag: tags("@first-run", true) }, async ({ page }) => {
      await openWelcome(page);
      await expect(page).toHaveScreenshot(`welcome-${mode}.png`);
    });

    test(`start-choice ${mode}`, { tag: "@first-run" }, async ({ page }) => {
      await openStartChoice(page);
      await expect(page).toHaveScreenshot(`start-choice-${mode}.png`);
    });

    for (const s of SHOTS) {
      test(`${s.name} ${mode}`, { tag: tags(s.tag, s.key) }, async ({ page }) => {
        await openShot(page, s);
        if (s.full) {
          // Grow the window to the page's height instead of using fullPage, which would paint the
          // fixed bottom bar in the middle of a long page. Measured once: a layout sized to 100vh would keep
          // growing with the window, so don't loop this.
          const viewport = page.viewportSize()!;
          const height = await page.evaluate(() => document.documentElement.scrollHeight);
          await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, height) });
        }
        await expect(s.part ? s.part(page) : page).toHaveScreenshot(`${s.name}-${mode}.png`);
      });
    }
  });
}
