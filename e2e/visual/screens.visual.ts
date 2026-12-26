// Visual regression: one screenshot per screen, in light and in dark + left-handed, at every size in sizes.ts.
// Phone portrait takes every screen and state; the other sizes take the key screens (tagged @key, picked by the
// project's grep in playwright.config.ts), which between them use every layout and sheet style.
// Baselines live in e2e/visual/__screenshots__/<size>/ and are made on Linux in the Playwright Docker image
// (the "update screenshots" workflow), never on a Mac: font rendering differs between systems.
// The screens themselves (SHOTS: add a new screen there, not here) are in screens.ts, shared with the accessibility spec.
import { expect, test } from '@playwright/test';
import { fitWindowToPage, heading, startSample } from '../helpers';
import { HIDE_VIEWPORT_SCROLLBAR, MODES, NOW, parkPointer, pinVersion, SHOTS, tags } from './screens';

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(mode, () => {
    test.beforeEach(async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.addInitScript(s => localStorage.setItem('tallylift.settings', JSON.stringify(s)), settings);
    });

    test(`welcome ${mode}`, { tag: tags('@first-run', true) }, async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
      await parkPointer(page);
      await expect(page).toHaveScreenshot(`welcome-${mode}.png`);
    });

    test(`start-choice ${mode}`, { tag: '@first-run' }, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await expect(page.getByRole('button', { name: 'Build my split' })).toBeVisible();
      await parkPointer(page);
      await expect(page).toHaveScreenshot(`start-choice-${mode}.png`);
    });

    for (const s of SHOTS) {
      test(`${s.name} ${mode}`, { tag: tags(s.tag, s.key) }, async ({ page }) => {
        test.skip(s.skipFrom !== undefined && page.viewportSize()!.width >= s.skipFrom, 'never shown at this width');
        await page.goto('/');
        await startSample(page);
        await expect(heading(page)).toContainText('Underhand Lat Pulldown');
        await s.open(page);
        await page.evaluate(() => document.fonts.ready);
        await pinVersion(page);
        // The chat sheet locks the page's scroll while it opens, so a classic scrollbar behind it came and went with
        // timing. Hide the viewport's scrollbar for the chat shots; the app's behaviour is untouched.
        if (s.tag === '@chat') await page.addStyleTag({ content: HIDE_VIEWPORT_SCROLLBAR });
        if (s.hideForShot) await page.addStyleTag({ content: `${s.hideForShot} { display: none; }` });
        if (s.full) {
          await fitWindowToPage(page);
        }
        await parkPointer(page);
        await expect(s.part ? s.part(page) : page).toHaveScreenshot(`${s.name}-${mode}.png`);
      });
    }
  });
}
