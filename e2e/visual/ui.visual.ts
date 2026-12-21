// Visual regression for the UI library (src/ui/): the gallery at phone and laptop size, in light and in dark and
// left-handed. Every press target in it must be at least 48 x 48 px. Baselines come from the "update screenshots"
// workflow, like every other (e2e/README.md#visual-regression).
import { expect, test, type Page } from '@playwright/test';
import { startSample } from '../helpers';

const MODES = {
  light: {},
  'dark-left': { theme: 'dark', leftHanded: true },
} as const;

/** The sizes the gallery is shot at; the other projects skip it. */
const SIZES = ['visual-phone', 'visual-laptop'];
const GALLERY = '#/profile/settings/developer/gallery';
const TAP = 48;

const openGallery = async (page: Page) => {
  await page.goto('/');
  await startSample(page);
  await page.goto(`/#/profile/settings/developer`);
  await page.getByRole('link', { name: 'UI gallery' }).click();
  await expect(page).toHaveURL(new RegExp(`${GALLERY}$`));
  await expect(page.getByRole('region', { name: 'UI components' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

for (const [mode, settings] of Object.entries(MODES)) {
  test.describe(`gallery ${mode}`, () => {
    test.beforeEach(async ({ page }, info) => {
      test.skip(!SIZES.includes(info.project.name), 'the gallery is shot at phone and laptop only');
      await page.addInitScript(s => localStorage.setItem('tallylift.settings', JSON.stringify(s)), settings);
    });

    test(`gallery ${mode}`, { tag: ['@shell', '@key'] }, async ({ page }) => {
      await openGallery(page);
      // Grow the window to the page's height so the whole gallery is in one shot (see screens.visual.ts).
      const viewport = page.viewportSize()!;
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, height) });
      await expect(page).toHaveScreenshot(`gallery-${mode}.png`);
    });

    test(`gallery targets are at least 48 px ${mode}`, { tag: ['@shell', '@key'] }, async ({ page }) => {
      await openGallery(page);
      const region = page.getByRole('region', { name: 'UI components' });
      const targets = region.locator('a, button, input[type=checkbox]');
      const count = await targets.count();
      expect(count).toBeGreaterThan(5);
      for (let i = 0; i < count; i++) {
        const target = targets.nth(i);
        // A switch's checkbox is only its control; the whole switch is the target.
        const box = await (
          (await target.getAttribute('type')) === 'checkbox'
            ? target.locator('xpath=ancestor::div[contains(@class, "fui-Switch")]')
            : target
        ).boundingBox();
        const name = (await target.getAttribute('aria-label')) ?? (await target.innerText());
        expect(box, name).not.toBeNull();
        expect(box!.height, `${name} height`).toBeGreaterThanOrEqual(TAP);
        expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(TAP);
      }
    });
  });
}
