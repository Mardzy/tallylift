// Visual regression for the UI library (src/ui/): the gallery at phone and laptop size, in light and in dark and
// left-handed. Every press target in it must be at least 48 x 48 px. Baselines come from the "update screenshots"
// workflow, like every other (e2e/README.md#visual-regression).
import { expect, test, type Page } from '@playwright/test';
import { fitWindowToPage, startSample } from '../helpers';

const MODES = {
  light: {},
  'dark-left': { theme: 'dark', leftHanded: true },
} as const;

/** The sizes the gallery is shot at; the other projects skip it. */
const SIZES = ['visual-phone', 'visual-laptop'];
const GALLERY = '#/more/settings/developer/gallery';
const TAP = 48;

/**
 * Moves the pointer to the top-left corner. Clicking the "UI gallery" link leaves it where the link was, and whichever
 * gallery control sits under it is drawn hovered or not depending on timing (same cause as screens.visual.ts).
 */
const parkPointer = (page: Page) => page.mouse.move(0, 0);

const openGallery = async (page: Page) => {
  await page.goto('/');
  await startSample(page);
  await page.goto(`/#/more/settings/developer`);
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
      // The whole gallery in one shot (see fitWindowToPage).
      await fitWindowToPage(page);
      await parkPointer(page);
      await expect(page).toHaveScreenshot(`gallery-${mode}.png`);
    });

    test(`gallery targets are at least 48 px ${mode}`, { tag: ['@shell', '@key'] }, async ({ page }) => {
      await openGallery(page);
      const region = page.getByRole('region', { name: 'UI components' });
      const targets = region.locator('a:visible, button:visible, input[type=checkbox]');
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

const GAP = 12;
const ABOVE_ROW = 20;
const BUTTON = 48;

test.describe('gallery buttons and action rows', () => {
  test.beforeEach(async ({ page: _page }, info) => {
    test.skip(!SIZES.includes(info.project.name), 'the gallery is shot at phone and laptop only');
  });

  test('every gallery button is 48 px tall', { tag: ['@shell', '@key'] }, async ({ page }) => {
    await openGallery(page);
    const buttons = page.getByRole('region', { name: 'UI components' }).locator('button:visible');
    const count = await buttons.count();
    expect(count).toBeGreaterThan(10);
    for (let i = 0; i < count; i++) {
      const box = (await buttons.nth(i).boundingBox())!;
      const name = (await buttons.nth(i).getAttribute('aria-label')) ?? (await buttons.nth(i).innerText());
      expect(box.height, `${name} height`).toBeCloseTo(BUTTON, 0);
    }
  });

  test(
    'an action row has 12 px between its buttons and sits 20 px below its content',
    { tag: ['@shell', '@key'] },
    async ({ page }, info) => {
      await openGallery(page);
      const group = page.getByRole('region', { name: 'UI components' }).locator('.tl-ActionRow').first();
      const content = group.locator('xpath=preceding-sibling::p[1]');
      const [cancel, save] = [
        group.getByRole('button', { name: 'Cancel' }),
        group.getByRole('button', { name: 'Save' }),
      ];
      const [c, s, above] = [
        (await cancel.boundingBox())!,
        (await save.boundingBox())!,
        (await content.boundingBox())!,
      ];
      expect(Math.min(c.y, s.y) - (above.y + above.height), 'content to action row').toBeCloseTo(ABOVE_ROW, 0);
      if (info.project.name === 'visual-phone') {
        // Under 420 px: the primary is full width and the secondary sits beneath it, 12 px down.
        const row = (await group.boundingBox())!;
        expect(s.width).toBeCloseTo(row.width, 0);
        expect(c.y - (s.y + s.height), 'primary to secondary').toBeCloseTo(GAP, 0);
        expect(s.y).toBeLessThan(c.y);
      } else {
        // From 420 px: side by side on one line, 12 px apart.
        expect(s.y).toBeCloseTo(c.y, 0);
        expect(s.x - (c.x + c.width), 'secondary to primary').toBeCloseTo(GAP, 0);
      }
    },
  );

  test(
    'a sheet is a bottom drawer at 360 px and a centred dialog at 820 px',
    { tag: ['@shell'] },
    async ({ page }, info) => {
      test.skip(info.project.name !== 'visual-phone', 'sets its own sizes');
      await openGallery(page);
      await page.getByRole('button', { name: 'Open sheet' }).click();
      const sheet = page.getByRole('dialog', { name: 'Sheet title' });
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(400);
      const phone = page.viewportSize()!;
      const drawer = (await sheet.boundingBox())!;
      expect(drawer.y + drawer.height, 'bottom edge').toBeCloseTo(phone.height, 0);
      // The app's width, not the viewport's: a classic scrollbar takes some of it.
      const pageWidth = await page.evaluate(
        () => document.querySelector('.fui-FluentProvider')!.getBoundingClientRect().width,
      );
      expect(drawer.width, 'full width').toBeCloseTo(pageWidth, 0);
      await page.keyboard.press('Escape');
      await expect(sheet).toBeHidden();
      await page.setViewportSize({ width: 820, height: 1180 });
      await page.getByRole('button', { name: 'Open sheet' }).click();
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(400);
      const dialog = (await sheet.boundingBox())!;
      // Centred in the window less its scrollbar, which takes up to 15 px.
      expect(Math.abs(dialog.x + dialog.width / 2 - 410), 'centred').toBeLessThan(10);
      expect(dialog.y + dialog.height, 'clear of the bottom edge').toBeLessThan(1180 - 8);
    },
  );
});

test.describe('gallery plan editor', () => {
  test.beforeEach(async ({ page: _page }, info) => {
    test.skip(!SIZES.includes(info.project.name), 'the gallery is shot at phone and laptop only');
  });

  test('every plan and rotation editor button is 48 px tall', { tag: ['@shell', '@key'] }, async ({ page }) => {
    await openGallery(page);
    const buttons = page
      .locator('section')
      .filter({ has: page.getByRole('heading', { name: /^(Plan|Rotation) editor/ }) })
      .locator('button:visible');
    const count = await buttons.count();
    expect(count).toBeGreaterThan(20);
    for (let i = 0; i < count; i++) {
      const box = (await buttons.nth(i).boundingBox())!;
      const name = (await buttons.nth(i).getAttribute('aria-label')) ?? (await buttons.nth(i).innerText());
      expect(box.height, `${name} height`).toBeCloseTo(BUTTON, 0);
    }
  });
});
