import { expect, test, type Page } from '@playwright/test';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { more, heading, startSample, clearErrors, appHooks, chooseBackup } from './helpers';

// Silo: Profile, settings and units. Run alone with `pnpm e2e --grep @profile`.
appHooks();

test.describe('Profile, settings and units', { tag: '@profile' }, () => {
  test.describe('settings: theme and left-handed mode', () => {
    const open = async (page: Page) => {
      await more(page, /Settings/);
    };
    /** The colour the page really shows: the first opaque background from a point near the left edge up to <html>. */
    const pageBackground = (page: Page) =>
      page.evaluate(() => {
        for (let el: Element | null = document.elementFromPoint(2, 400); el; el = el.parentElement) {
          const colour = getComputedStyle(el).backgroundColor;
          if (colour !== 'rgba(0, 0, 0, 0)' && colour !== 'transparent') return colour;
        }
        return '';
      });

    test('dark theme applies and persists across reload', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await open(page);
      const light = await pageBackground(page);
      await page.getByRole('radio', { name: 'Dark' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect.poll(() => pageBackground(page)).not.toBe(light); // the app repaints live, no reload needed
      await page.getByRole('link', { name: 'Train', exact: true }).click();
      await expect(heading(page)).toBeVisible();
      await page.getByRole('button', { name: 'Log set 1' }).click();
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
      await expect(page.locator('main').first()).toBeVisible();
      await open(page);
      await expect(page.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
      await page.getByRole('radio', { name: 'Light' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('saved settings are applied before the app loads (no flash)', async ({ page }) => {
      await page.addInitScript(() =>
        localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true })),
      );
      await page.route('**/src/main.tsx*', r => r.abort()); // the app never starts: only index.html's inline script runs
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(page.locator('html')).toHaveAttribute('data-hand', 'left');
      expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
      clearErrors(); // the aborted app script is expected here
    });

    test('light is the default, even when the device prefers dark; System is opt-in', async ({ browser }) => {
      const page = await (
        await browser.newContext({ colorScheme: 'dark', viewport: { width: 360, height: 740 } })
      ).newPage();
      await page.goto('/');
      await startSample(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('light');
      await more(page, /Settings/);
      await expect(page.getByRole('radio', { name: 'Light' })).toHaveAttribute('aria-checked', 'true');
      const light = await pageBackground(page);
      await page.getByRole('radio', { name: 'System' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'system');
      await expect.poll(() => pageBackground(page)).not.toBe(light); // System follows the dark device live
      await page.reload(); // index.html's inline script reads the saved choice and follows the device
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'system');
      expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
    });

    test('left-handed mode mirrors the bottom bar, steppers and action buttons, and persists', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      const x = async (name: string) =>
        (await page.getByRole('link', { name: new RegExp(`^${name}`) }).boundingBox())!.x;
      const nav = page.getByRole('navigation', { name: 'Main' });
      expect(await x('Train')).toBeLessThan(await x('More'));
      const minusX = async () => (await page.getByRole('button', { name: 'Weight (kg) minus' }).boundingBox())!.x;
      const plusX = async () => (await page.getByRole('button', { name: 'Weight (kg) plus' }).boundingBox())!.x;
      expect(await minusX()).toBeLessThan(await plusX());
      await more(page, /Settings/);
      await page.getByRole('switch', { name: 'Left-handed mode' }).check();
      expect(await x('Train')).toBeGreaterThan(await x('More')); // bar mirrored
      await nav.getByRole('link', { name: 'Train', exact: true }).click();
      await expect(heading(page)).toBeVisible();
      expect(await minusX()).toBeGreaterThan(await plusX()); // steppers mirrored
      for (const name of ['Weight (kg) minus', 'Weight (kg) plus', 'Log set 1']) {
        const b = (await page.getByRole('button', { name }).boundingBox())!;
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(360);
      }
      await page.getByRole('button', { name: 'Mark exercise done' }).click();
      await page.reload();
      await expect(heading(page)).toBeVisible();
      expect(await x('Train')).toBeGreaterThan(await x('More')); // persisted
    });

    test('nothing navigational sits at the top: the header is a plain title band', async ({ page }) => {
      for (const name of ['Train', 'Results']) {
        await page.getByRole('link', { name }).click();
        await expect(page.getByRole('link', { name })).toHaveAttribute('aria-current', 'page'); // the screen has switched
        const links = await page
          .locator('header a, header button, header select')
          .evaluateAll(els =>
            els
              .filter(e => !/^(Add |More actions|Calendar|AI coach)/.test(e.getAttribute('aria-label') ?? ''))
              .map(e => ({ y: e.getBoundingClientRect().y, h: e.getBoundingClientRect().height })),
          );
        expect(
          links.filter(l => l.y + l.h < 150),
          name,
        ).toEqual([]);
      }
    });
  });

  test.describe('settings: units, and leaving the sample data', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await more(page, /Settings/);
    });
    const demoFiles = (page: Page) =>
      page.evaluate(() => JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>);

    test('theme and units are radiogroups, and changing each updates the screen', async ({ page }) => {
      await expect(page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio')).toHaveCount(3);
      await expect(page.getByRole('radiogroup', { name: 'Units' }).getByRole('radio')).toHaveCount(2);
      await page.getByRole('radio', { name: 'Imperial (lb, in)' }).click();
      await expect(page.getByRole('radio', { name: 'Imperial (lb, in)' })).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByRole('radio', { name: 'Metric (kg, cm)' })).toHaveAttribute('aria-checked', 'false');
      await page.getByRole('radio', { name: 'Dark' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect(page.getByRole('radio', { name: 'Dark' })).toHaveAttribute('aria-checked', 'true');
    });

    test('Settings has a Health and safety row that opens the full text in About', async ({ page }) => {
      await page.getByRole('link', { name: /Health and safety/ }).click();
      await expect(page).toHaveURL(/#\/more\/about$/);
      await expect(page.getByRole('region', { name: 'Health and safety' })).toBeVisible();
    });

    test('an older agreed Health and safety version asks again on launch; I understand saves the current one', async ({
      page,
    }) => {
      await page.evaluate(() =>
        localStorage.setItem('tallylift.disclaimer', JSON.stringify({ version: 0, at: '2026-01-01T00:00:00.000Z' })),
      );
      await page.reload();
      const dialog = page.getByRole('dialog', { name: 'Health and safety has changed' });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: 'I understand' }).click();
      await expect(dialog).toBeHidden();
      const ack = JSON.parse((await page.evaluate(() => localStorage.getItem('tallylift.disclaimer')))!) as {
        version: number;
      };
      expect(ack.version).toBe(DISCLAIMER_VERSION);
    });

    test('on the sample data, Settings shows Reset and Stop and no folder row', async ({ page }) => {
      await expect(page.getByRole('button', { name: 'Reset sample data' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Stop using sample data' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Change data folder' })).toHaveCount(0);
      await expect(page.getByText('Data folder')).toHaveCount(0);
    });

    test('Export my data downloads tallylift-YYYY-MM-DD.zip and says so', async ({ page }) => {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Export my data' }).click();
      expect((await download).suggestedFilename()).toMatch(/^tallylift-\d{4}-\d{2}-\d{2}\.zip$/);
      await expect(
        page.getByRole('status', { name: 'Notification' }).getByText(/^Saved tallylift-\d{4}-\d{2}-\d{2}\.zip$/),
      ).toBeVisible();
    });

    test('Restore from a backup asks first, then brings the exported files back', async ({ page }) => {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Export my data' }).click();
      const backup = await (await download).path();
      await page.getByRole('link', { name: 'Train', exact: true }).click();
      await page.getByRole('button', { name: 'Log set 1' }).click();
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
      await more(page, /Settings/);
      const dialog = page.getByRole('dialog', { name: 'Restore this backup?' });
      const before = await demoFiles(page);

      await chooseBackup(page, backup);
      await expect(dialog).toContainText('will be replaced');
      await expect(dialog).toContainText('1 day will lose something logged since this backup');
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      expect(await demoFiles(page)).toEqual(before);

      await chooseBackup(page, { name: 'x.zip', mimeType: 'application/zip', buffer: Buffer.from('nope') });
      await expect(page.getByRole('alert')).toContainText("That file isn't a zip");
      expect(await demoFiles(page)).toEqual(before);

      await chooseBackup(page, backup);
      await dialog.getByRole('button', { name: 'Restore' }).click();
      await expect(page.getByRole('status', { name: 'Notification' }).getByText('Backup restored')).toBeVisible();
      expect(await demoFiles(page)).not.toEqual(before);
      // The restored files are the person's own now: the sample data's actions are gone.
      await expect(page.getByRole('button', { name: 'Reset sample data' })).toHaveCount(0);
    });

    test('every button is 48 px tall, 12 px apart, 20 px under the note', async ({ page }) => {
      const reset = (await page.getByRole('button', { name: 'Reset sample data' }).boundingBox())!;
      const stop = (await page.getByRole('button', { name: 'Stop using sample data' }).boundingBox())!;
      expect(reset.height).toBe(48);
      expect(stop.height).toBe(48);
      expect(stop.y - (reset.y + reset.height)).toBe(12);
      const note = (await page.getByText('You are looking at sample data').boundingBox())!;
      expect(reset.y - (note.y + note.height)).toBeGreaterThanOrEqual(20);
    });

    test('Reset (after confirm) brings back a sample day deleted earlier, and drops one added', async ({ page }) => {
      await page.getByRole('link', { name: 'Train', exact: true }).click();
      await page.getByRole('button', { name: 'Log set 1' }).click(); // the first write saves the whole demo in localStorage
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
      const day = Object.keys(await demoFiles(page)).find(k => /\/log\/2026-12-0\d\.md$/.test(k))!;
      expect(day).toBeTruthy();
      await more(page, /Settings/);
      await page.evaluate(k => {
        const stored = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
        delete stored[k];
        stored[k.replace(/[^/]+$/, '2030-01-01.md')] = 'added';
        localStorage.setItem('tallylift.demoFiles', JSON.stringify(stored));
      }, day);
      await page.reload();
      await page.getByRole('button', { name: 'Reset sample data' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
      expect(Object.keys(await demoFiles(page))).not.toContain(day); // Cancel changed nothing
      await page.getByRole('button', { name: 'Reset sample data' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Reset sample data' }).click();
      await expect(page.getByRole('status', { name: 'Notification' })).toContainText('Sample data reset');
      const files = Object.keys(await demoFiles(page));
      expect(files).toContain(day);
      expect(files.some(k => k.endsWith('2030-01-01.md'))).toBe(false);
    });

    test('Stop (after confirm) shows the welcome screen', async ({ page }) => {
      await page.getByRole('button', { name: 'Stop using sample data' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('button', { name: 'Stop using sample data' })).toBeVisible();
      await page.getByRole('button', { name: 'Stop using sample data' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Stop using sample data' }).click();
      await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    });
  });

  test.describe('CRUD: profile', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile');
    });

    test('edit details with validation, units conversion, and add, edit, delete bodyweight with Undo', async ({
      page,
    }) => {
      await page.getByRole('link', { name: 'Edit profile' }).click();
      await page.getByLabel('Date of birth', { exact: true }).fill('31/02/1990');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByRole('alert')).toContainText('real date');
      await page.getByLabel('Date of birth', { exact: true }).fill('01/01/2090');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByRole('alert')).toContainText('future');
      await page.getByLabel('Date of birth', { exact: true }).fill('15/06/1990');
      await expect(page.getByText(/^Age: \d+$/)).toBeVisible();
      await page.getByLabel('Height').fill('180');
      await page.getByLabel('Goals').fill('Pull-up x 10\nBench 100 kg');
      await page.getByRole('button', { name: 'Save changes' }).click();
      const about = page.getByRole('region', { name: 'About you' });
      await expect(about).toContainText('180 cm');
      await expect(about).toContainText('1990-06-15');
      await expect(about).toContainText('Bench 100 kg');

      await page.getByRole('link', { name: 'Add bodyweight' }).click();
      await page.getByLabel('Date', { exact: true }).fill('01/12/2026');
      await page.getByLabel('Weight (kg)').fill('5');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('alert')).toContainText('Weight is too low. Enter 20 to 400 kg');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      const bw = page.getByRole('region', { name: 'Bodyweight' });
      await expect(bw).toContainText("Dec. 1 '26");
      await expect(bw).toContainText('80 kg');
      await page.getByRole('link', { name: 'Add bodyweight' }).click();
      await page.getByLabel('Date', { exact: true }).fill('01/12/2026'); // duplicate date
      await page.getByLabel('Weight (kg)').fill('81');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('alert')).toContainText('already');
      await page.getByLabel('Date', { exact: true }).fill('08/12/2026');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(bw.locator('li').first()).toContainText("Dec. 8 '26"); // newest first
      await bw.getByRole('link', { name: "Edit Dec. 8 '26" }).click();
      await page.getByLabel('Weight (kg)').fill('79.5');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(bw).toContainText('79.5 kg');

      await page.goto('/#/profile/settings'); // units live in Settings and apply everywhere
      await page.getByRole('radio', { name: /Imperial/ }).click();
      await page.goto('/#/profile');
      await expect(about).toContainText(`5'10.9"`);
      await expect(bw).toContainText('175.3 lb');

      await bw.getByRole('button', { name: "Delete Dec. 8 '26" }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
      await expect(bw).not.toContainText("Dec. 8 '26");
      await page.getByRole('status', { name: 'Notification' }).getByRole('button', { name: 'Undo' }).click();
      await expect(bw).toContainText("Dec. 8 '26");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.reload();
      await expect(page.getByRole('region', { name: 'About you' })).toContainText('1990-06-15');
    });
  });

  test.describe('Profile screen layout', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile');
    });

    test('empty sections offer Add, and every button and row is at least 48 px tall', async ({ page }) => {
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute('data-href', '#/more');
      const weight = page.getByRole('region', { name: 'Bodyweight' });
      await expect(weight).toContainText('No entries yet.');
      await page.getByRole('link', { name: 'Add bodyweight' }).click();
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      for (const el of await page
        .getByRole('main')
        .getByRole('link')
        .or(page.getByRole('main').getByRole('button'))
        .all()) {
        expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      }
      for (const row of await weight.locator('li').all())
        expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });
  });

  test.describe('Edit profile form', () => {
    for (const left of [false, true]) {
      test(`action row${left ? ' (left-handed)' : ''}: 48 px buttons, 12 px between them, at least 20 px after the fields; Back and Cancel go to Profile`, async ({
        page,
      }) => {
        await page.evaluate(settings => localStorage.setItem('tallylift.settings', JSON.stringify(settings)), {
          theme: 'light',
          leftHanded: left,
          units: 'metric',
        });
        await page.reload();
        for (const width of [360, 600]) {
          await page.setViewportSize({ width, height: 740 });
          await page.goto('/#/profile/edit');
          const save = (await page.getByRole('button', { name: 'Save changes' }).boundingBox())!;
          const cancel = (await page.getByRole('link', { name: 'Cancel' }).boundingBox())!;
          const goals = (await page.getByLabel('Goals').boundingBox())!;
          expect(save.height).toBe(48);
          expect(cancel.height).toBe(48);
          if (width < 420) {
            expect(cancel.y - (save.y + save.height)).toBe(12); // Save first, Cancel beneath it
          } else if (left) {
            expect(cancel.x - (save.x + save.width)).toBe(12); // mirrored: Save on the left
          } else {
            expect(save.x - (cancel.x + cancel.width)).toBe(12); // Cancel, then Save
          }
          expect(Math.min(save.y, cancel.y) - (goals.y + goals.height)).toBeGreaterThanOrEqual(20);
        }
        await page.getByRole('link', { name: 'Cancel' }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
        await page.goto('/#/profile/edit');
        await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute('data-href', '#/profile');
      });
    }

    test('Cancel with unsaved changes asks, and Discard leaves without saving', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/edit');
      await page.getByLabel('Goals').fill('Never saved');
      await page.getByRole('link', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.getByRole('button', { name: 'Discard changes' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'About you' })).not.toContainText('Never saved');
    });

    test('asks before leaving with unsaved changes, and not after saving', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/edit');
      await page.getByLabel('Goals').fill('Squat 140 kg');
      await page.getByRole('link', { name: 'Back' }).click();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.getByRole('button', { name: 'Keep editing' }).click();
      await expect(page.getByLabel('Goals')).toHaveValue('Squat 140 kg');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByRole('region', { name: 'About you' })).toContainText('Squat 140 kg');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('the date picker fills the date of birth', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/edit');
      await page.locator('input[type="date"]').fill('1990-06-15');
      await expect(page.getByLabel('Date of birth', { exact: true })).toHaveValue('1990-06-15');
    });
  });

  test.describe('Bodyweight form', () => {
    for (const left of [false, true]) {
      test(`action row${left ? ' (left-handed)' : ''}: 48 px buttons, 12 px between them, at least 20 px after the fields; Back and Cancel go to Profile`, async ({
        page,
      }) => {
        await page.evaluate(settings => localStorage.setItem('tallylift.settings', JSON.stringify(settings)), {
          theme: 'light',
          leftHanded: left,
          units: 'metric',
        });
        await page.reload();
        for (const width of [360, 600]) {
          await page.setViewportSize({ width, height: 740 });
          await page.goto('/#/profile/weight/new');
          const add = (await page.getByRole('button', { name: 'Add entry' }).boundingBox())!;
          const cancel = (await page.getByRole('link', { name: 'Cancel' }).boundingBox())!;
          const weight = (await page.getByLabel('Weight (kg)').boundingBox())!;
          expect(add.height).toBe(48);
          expect(cancel.height).toBe(48);
          if (width < 420) {
            expect(cancel.y - (add.y + add.height)).toBe(12);
          } else if (left) {
            expect(cancel.x - (add.x + add.width)).toBe(12);
          } else {
            expect(add.x - (cancel.x + cancel.width)).toBe(12);
          }
          expect(Math.min(add.y, cancel.y) - (weight.y + weight.height)).toBeGreaterThanOrEqual(20);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width); // the hidden date input adds no sideways scroll
        }
        await page.getByRole('link', { name: 'Cancel' }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
        await page.goto('/#/profile/weight/new');
        await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute('data-href', '#/profile');
      });
    }

    test('Cancel with an unsaved weight asks, and Discard leaves without saving', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/weight/new');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('link', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.getByRole('button', { name: 'Discard changes' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Bodyweight' })).toContainText('No entries yet.');
    });

    test('system Back asks about an unsaved weight, and Back again keeps editing', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile');
      // The app has to see Profile before the next move, or Back would land on an entry it never numbered.
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
      await page.goto('/#/profile/weight/new');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.goBack();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.goBack();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByLabel('Weight (kg)')).toHaveValue('80');
      await page.goBack();
      await page.getByRole('button', { name: 'Discard changes' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
    });

    test('the date picker fills the date', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/weight/new');
      await page.locator('input[type="date"]').fill('2026-12-01');
      await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-12-01');
    });

    test('an entry that does not exist says so', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/weight/2020-01-01');
      await expect(page.getByRole('heading', { level: 1, name: 'Edit bodyweight' })).toBeVisible();
      await expect(page.getByText('No such entry.')).toBeVisible();
    });
  });

  test.describe('Measurements form', () => {
    for (const left of [false, true]) {
      test(`action row${left ? ' (left-handed)' : ''}: 48 px buttons, 12 px between them, at least 20 px after the fields; Back and Cancel go to Profile`, async ({
        page,
      }) => {
        await page.evaluate(settings => localStorage.setItem('tallylift.settings', JSON.stringify(settings)), {
          theme: 'light',
          leftHanded: left,
          units: 'metric',
        });
        await page.reload();
        for (const width of [360, 600]) {
          await page.setViewportSize({ width, height: 740 });
          await page.goto('/#/profile/measurements/new');
          const add = (await page.getByRole('button', { name: 'Add entry' }).boundingBox())!;
          const cancel = (await page.getByRole('link', { name: 'Cancel' }).boundingBox())!;
          const lastField = (await page.getByLabel('Calf (cm)').boundingBox())!;
          expect(add.height).toBe(48);
          expect(cancel.height).toBe(48);
          if (width < 420) {
            expect(cancel.y - (add.y + add.height)).toBe(12);
          } else if (left) {
            expect(cancel.x - (add.x + add.width)).toBe(12);
          } else {
            expect(add.x - (cancel.x + cancel.width)).toBe(12);
          }
          expect(Math.min(add.y, cancel.y) - (lastField.y + lastField.height)).toBeGreaterThanOrEqual(20);
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width); // the hidden date input adds no sideways scroll
        }
        await page.getByRole('link', { name: 'Cancel' }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
        await page.goto('/#/profile/measurements/new');
        await expect(page.getByRole('link', { name: 'Back' })).toHaveAttribute('data-href', '#/profile');
      });
    }

    test('Cancel with an unsaved measurement asks, and Discard leaves without saving', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/measurements/new');
      await page.getByLabel('Waist (cm)').fill('80');
      await page.getByRole('link', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.getByRole('button', { name: 'Discard changes' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Measurements' })).toContainText('No entries yet.');
    });

    test('the date picker fills the date', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/measurements/new');
      await page.locator('input[type="date"]').fill('2026-12-01');
      await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-12-01');
    });

    test('an entry that does not exist says so', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/measurements/2020-01-01');
      await expect(page.getByRole('heading', { level: 1, name: 'Edit measurements' })).toBeVisible();
      await expect(page.getByText('No such entry.')).toBeVisible();
    });
  });

  test.describe('Units setting', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });
    test('imperial converts Today, exercise detail and logging; files stay in kg', async ({ page }) => {
      await expect(page.getByRole('radio', { name: /Imperial/ })).toHaveCount(0); // not in Profile
      await page.goto('/#/profile/settings');
      await page.getByRole('radio', { name: /Imperial/ }).click();
      await page.goto('/#/today');
      await expect(page.getByText(/Weights in lb/)).toBeVisible();
      await page.getByRole('textbox', { name: 'Weight (lb)' }).fill('100');
      await page.getByRole('button', { name: /^Log set/ }).click();
      await expect(
        page.getByRole('status', { name: 'Notification' }).or(page.locator('text=Saved set 1')).first(),
      ).toContainText('100');
      const file = await page.evaluate(() =>
        Object.entries(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>)
          .filter(([k]) => k.includes('/log/'))
          .map(([, v]) => v)
          .join('\n'),
      );
      expect(file).toContain('45.36');
      await expect(page.locator('table tbody tr').first()).toContainText('100');
    });
  });

  test.describe('CRUD: body measurements', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile');
    });

    test('log just a waist, then more fields; edit, delete with Undo; units follow Settings', async ({ page }) => {
      const card = page.getByRole('region', { name: 'Measurements' });
      await expect(card).toContainText('No entries yet');
      await page.getByRole('link', { name: 'Add measurements' }).click();
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByText('Enter at least one measurement')).toBeVisible();
      await page.getByLabel('Neck (cm)').fill('5');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('alert')).toContainText('Measurement is too low. Enter 10 to 250 cm');
      await page.getByLabel('Neck (cm)').fill('');
      await page.getByLabel('Date', { exact: true }).fill('01/12/2026');
      await page.getByLabel('Waist (cm)').fill('84.5');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(card).toContainText("Dec. 1 '26");
      await expect(card).toContainText('Waist 84.5 cm');
      await expect(card).not.toContainText('Neck');
      // a second, fuller day: newest first
      await page.getByRole('link', { name: 'Add measurements' }).click();
      await page.getByLabel('Date', { exact: true }).fill('08/12/2026');
      await page.getByLabel('Date', { exact: true }).fill('01/12/2026'); // duplicate date is refused
      await page.getByLabel('Waist (cm)').fill('83');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('alert')).toContainText('already');
      await page.getByLabel('Date', { exact: true }).fill('08/12/2026');
      for (const [f, v] of [
        ['Neck', '38'],
        ['Shoulders', '118'],
        ['Chest', '100'],
        ['Waist', '83'],
        ['Hips', '99'],
        ['Upper arm, left', '35.5'],
        ['Upper arm, right', '36'],
        ['Thigh, left', '59'],
        ['Thigh, right', '60'],
        ['Calf', '38'],
      ] as [string, string][])
        await page.getByLabel(`${f} (cm)`).fill(v);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(card.locator('li').first()).toContainText("Dec. 8 '26");
      await expect(card.locator('li').first()).toContainText('Upper arm, right 36 cm');
      await expect(card.locator('li').first()).toContainText('Calf 38 cm');
      for (const b of await card
        .locator('li')
        .first()
        .getByRole('button')
        .or(card.locator('li').first().getByRole('link'))
        .all())
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      await card.getByRole('link', { name: "Edit measurements Dec. 8 '26" }).click();
      await page.getByLabel('Waist (cm)').fill('82');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(card.locator('li').first()).toContainText('Waist 82 cm');
      await page.goto('/#/profile/settings');
      await page.getByRole('radio', { name: /Imperial/ }).click();
      await page.goto('/#/profile');
      await expect(card).toContainText('Waist 32.3 in');
      await card.getByRole('button', { name: "Delete measurements Dec. 8 '26" }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
      await expect(card).not.toContainText("Dec. 8 '26");
      await page.getByRole('status', { name: 'Notification' }).getByRole('button', { name: 'Undo' }).click();
      await expect(card).toContainText("Dec. 8 '26");
      await page.reload();
      await expect(card).toContainText('Calf 15 in');
    });

    test('works in dark and left-handed mode', async ({ page }) => {
      await page.evaluate(() =>
        localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true })),
      );
      await page.reload();
      await page.getByRole('link', { name: 'Add measurements' }).click(); // the empty state's button
      await page.getByLabel('Waist (cm)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('region', { name: 'Measurements' })).toContainText('Waist 80 cm');
      const secondaryBox = (await page.getByRole('link', { name: 'Add measurements' }).boundingBox())!;
      expect(secondaryBox.x + secondaryBox.width / 2).toBeLessThan(page.viewportSize()!.width / 2); // mirrored to the left half
      const half = page.viewportSize()!.width / 2;
      const secondary = page.getByRole('region', { name: 'Measurements' }).getByText('Waist 80 cm');
      expect(await secondary.evaluate(el => getComputedStyle(el).textAlign)).toBe('right'); // Fluent's Text says start; a mirrored row overrides it
      const box = (await secondary.boundingBox())!;
      expect(box.x + box.width).toBeGreaterThan(half * 1.6); // and sits at the right edge
      await page.goto('/#/profile/weight/new');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      const addWeight = (await page.getByRole('link', { name: 'Add bodyweight' }).boundingBox())!;
      expect(addWeight.x + addWeight.width / 2).toBeLessThan(half); // bodyweight's Add is mirrored too
      const title = (await page.getByRole('region', { name: 'About you' }).getByText('Date of birth').boundingBox())!;
      expect(title.x + title.width / 2).toBeGreaterThan(half); // a row's title sits at the right edge, its value at the left
    });
  });

  test.describe('Imperial entry, display and edit', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/profile/settings');
      await page.getByRole('radio', { name: /Imperial/ }).click();
    });

    test('bodyweight, height (ft and in) and measurements all follow the setting and round-trip exactly', async ({
      page,
    }) => {
      await page.goto('/#/profile/weight/new');
      await expect(page.getByLabel('Weight (lb)')).toBeVisible();
      await expect(page.getByLabel('Weight (kg)')).toHaveCount(0);
      await page.getByLabel('Date', { exact: true }).fill('01/12/2026');
      await page.getByLabel('Weight (lb)').fill('175');
      await page.getByRole('button', { name: 'Add entry' }).click();
      const bw = page.getByRole('region', { name: 'Bodyweight' });
      await expect(bw).toContainText("Dec. 1 '26");
      await expect(bw).toContainText('175 lb');
      await bw.getByRole('link', { name: "Edit Dec. 1 '26" }).click();
      await expect(page.getByLabel('Weight (lb)')).toHaveValue('175'); // not 79.4 or 175.1
      await page.getByLabel('Weight (lb)').fill('172.5');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(bw).toContainText('172.5 lb');
      expect(
        await page.evaluate(() =>
          Object.values(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>).join(
            '\n',
          ),
        ),
      ).toContain('| 2026-12-01 | 78.24 |');

      await page.goto('/#/profile/edit');
      await expect(page.getByLabel('Height (cm)')).toHaveCount(0);
      const about = page.getByRole('region', { name: 'About you' });
      for (const [typed, shown] of [
        ['5\'8"', '5\'8"'],
        ['5 11', '5\'11"'],
        ['5ft 9in', '5\'9"'],
        ['6', '6\'0"'],
      ] as [string, string][]) {
        await page.getByLabel('Height (ft and in)').fill(typed);
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(about).toContainText(`Height${shown}`.replace('Height', ''));
        await expect(about).not.toContainText(' in\n'); // never inches alone
        await page.goto('/#/profile/edit');
        await expect(page.getByLabel('Height (ft and in)')).toHaveValue(shown); // edit form shows the same format
      }
      await page.getByLabel('Height (ft and in)').fill('5 12'); // 12 inches is not a valid remainder
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByRole('alert')).toContainText('Enter feet and inches');
      await page.getByLabel('Height (ft and in)').fill('5\'11"');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(about).toContainText('5\'11"');
      expect(
        await page.evaluate(() =>
          Object.values(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>).join(
            '\n',
          ),
        ),
      ).toContain('height_cm: 180.34');

      await page.goto('/#/profile/measurements/new');
      await expect(page.getByLabel('Waist (in)')).toBeVisible();
      await page.getByLabel('Waist (in)').fill('32');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await expect(page.getByRole('region', { name: 'Measurements' })).toContainText('Waist 32 in');
      // switching back to metric shows the same data in kg and cm
      await page.goto('/#/profile/settings');
      await page.getByRole('radio', { name: /Metric/ }).click();
      await page.goto('/#/profile');
      await expect(bw).toContainText('78.2 kg');
      await expect(about).toContainText('180.3 cm');
    });
  });

  // Every profile field, typed, saved, shown and opened again for editing, in both unit systems.
  test.describe('Every field in metric and imperial', () => {
    const FIELDS = [
      'Neck',
      'Shoulders',
      'Chest',
      'Waist',
      'Hips',
      'Upper arm, left',
      'Upper arm, right',
      'Thigh, left',
      'Thigh, right',
      'Calf',
    ];
    const files = (page: Page) =>
      page.evaluate(() =>
        Object.values(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>).join(
          '\n',
        ),
      );
    const setUnits = async (page: Page, name: RegExp) => {
      await page.goto('/#/profile/settings');
      await page.getByRole('radio', { name }).click();
      await expect(page.getByRole('radio', { name })).toHaveAttribute('aria-checked', 'true');
    };
    const CASES = [
      {
        units: 'metric',
        radio: /Metric/,
        w: 'kg',
        l: 'cm',
        weight: '80.5',
        height: '180.5',
        heightField: 'Height (cm)',
        heightShown: '180.5 cm',
        sizes: ['38', '118.5', '100', '84.5', '99', '35.5', '36', '59', '60.5', '38'],
        filed: { weight: '80.5', height: '180.5', waist: '84.5' },
        tooBig: {
          weight: ['400.5', 'Weight is too high. Enter 20 to 400 kg'],
          height: ['250.5', 'Height is too high. Enter 90 to 250 cm'],
          size: ['250.5', 'Measurement is too high. Enter 10 to 250 cm'],
        },
      },
      {
        units: 'imperial',
        radio: /Imperial/,
        w: 'lb',
        l: 'in',
        weight: '177.5',
        height: `5'11.5"`,
        heightField: 'Height (ft and in)',
        heightShown: `5'11.5"`,
        sizes: ['15', '46.5', '39.4', '33.3', '39', '14', '14.2', '23.2', '23.8', '15'],
        filed: { weight: '80.51', height: '181.61', waist: '84.58' },
        tooBig: {
          weight: ['881', 'Weight is too high. Enter 45 to 880 lb'],
          height: [`8'3"`, `Height is too high. Enter 2'11" to 8'2"`],
          size: ['98.5', 'Measurement is too high. Enter 4 to 98 in'],
        },
      },
    ] as const;

    for (const c of CASES) {
      test(`${c.units}: date of birth, height, goals, bodyweight and all ten measurements`, async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 740 });
        await setUnits(page, c.radio);

        // About you: date of birth, height, goals
        await page.goto('/#/profile/edit');
        await page.getByLabel('Date of birth', { exact: true }).fill('15/06/1990');
        await page.getByLabel(c.heightField).fill(c.tooBig.height[0]);
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(page.getByRole('alert')).toHaveText(c.tooBig.height[1]);
        await page.getByLabel(c.heightField).fill(c.units === 'metric' ? '180.55' : `5'11.25"`);
        await page.getByRole('button', { name: 'Save changes' }).click();
        await expect(page.getByRole('alert')).toContainText('at most one decimal place');
        await page.getByLabel(c.heightField).fill(c.height);
        await page.getByLabel('Goals').fill('Squat 140 kg\nRun 5 km');
        await page.getByRole('button', { name: 'Save changes' }).click();
        const about = page.getByRole('region', { name: 'About you' });
        await expect(about).toContainText('1990-06-15');
        await expect(about).toContainText(c.heightShown);
        await expect(about).toContainText('Squat 140 kg');
        await expect(about).toContainText('Run 5 km');
        await page.getByRole('link', { name: 'Edit profile' }).click();
        await expect(page.getByLabel('Date of birth', { exact: true })).toHaveValue('1990-06-15');
        await expect(page.getByLabel(c.heightField)).toHaveValue(c.units === 'metric' ? c.height : c.heightShown);
        await expect(page.getByLabel('Goals')).toHaveValue('Squat 140 kg\nRun 5 km');

        // Bodyweight
        await page.goto('/#/profile/weight/new');
        await page.getByLabel('Date', { exact: true }).fill('01/12/2026');
        await page.getByLabel(`Weight (${c.w})`).fill(c.tooBig.weight[0]);
        await page.getByRole('button', { name: 'Add entry' }).click();
        await expect(page.getByRole('alert')).toHaveText(c.tooBig.weight[1]);
        await page.getByLabel(`Weight (${c.w})`).fill(`${c.weight}5`);
        await page.getByRole('button', { name: 'Add entry' }).click();
        await expect(page.getByRole('alert')).toHaveText('Weight can have at most one decimal place');
        await page.getByLabel(`Weight (${c.w})`).fill(c.weight);
        await page.getByRole('button', { name: 'Add entry' }).click();
        const bw = page.getByRole('region', { name: 'Bodyweight' });
        await expect(bw).toContainText("Dec. 1 '26");
        await expect(bw).toContainText(`${c.weight} ${c.w}`);
        await bw.getByRole('link', { name: "Edit Dec. 1 '26" }).click();
        await expect(page.getByLabel('Date', { exact: true })).toHaveValue('2026-12-01');
        await expect(page.getByLabel(`Weight (${c.w})`)).toHaveValue(c.weight);

        // Measurements: every field
        await page.goto('/#/profile/measurements/new');
        await page.getByLabel('Date', { exact: true }).fill('01/12/2026');
        for (const [i, f] of FIELDS.entries()) await page.getByLabel(`${f} (${c.l})`).fill(c.sizes[i]!);
        await page.getByLabel(`Calf (${c.l})`).fill(c.tooBig.size[0]);
        await page.getByLabel(`Neck (${c.l})`).fill(`${c.sizes[0]}.25`);
        await page.getByRole('button', { name: 'Add entry' }).click();
        await expect(page.getByRole('alert')).toHaveText(['Use at most one decimal place', c.tooBig.size[1]]); // Neck first, then Calf, in field order
        await page.getByLabel(`Calf (${c.l})`).fill(c.sizes[9]!);
        await page.getByLabel(`Neck (${c.l})`).fill(c.sizes[0]!);
        await page.getByRole('button', { name: 'Add entry' }).click();
        const card = page.getByRole('region', { name: 'Measurements' });
        for (const [i, f] of FIELDS.entries()) await expect(card).toContainText(`${f} ${c.sizes[i]} ${c.l}`);
        await card.getByRole('link', { name: "Edit measurements Dec. 1 '26" }).click();
        for (const [i, f] of FIELDS.entries()) await expect(page.getByLabel(`${f} (${c.l})`)).toHaveValue(c.sizes[i]!);
        await page.getByRole('button', { name: 'Save changes' }).click(); // saving unchanged keeps every value
        for (const [i, f] of FIELDS.entries()) await expect(card).toContainText(`${f} ${c.sizes[i]} ${c.l}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

        // Files hold kg and cm whatever the setting
        const md = await files(page);
        expect(md).toContain(`| 2026-12-01 | ${c.filed.weight} |`);
        expect(md).toContain(`height_cm: ${c.filed.height}`);
        expect(md).toContain(`| ${c.filed.waist} |`);

        // And a reload keeps it all
        await page.reload();
        await expect(about).toContainText(c.heightShown);
        await expect(bw).toContainText(`${c.weight} ${c.w}`);
        await expect(card).toContainText(`Waist ${c.sizes[3]} ${c.l}`);
      });
    }
  });
});
