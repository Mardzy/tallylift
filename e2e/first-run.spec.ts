import { expect, test, type Page } from '@playwright/test';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { startSample, appHooks, chooseBackup, heading, more, pickExercise } from './helpers';

// Silo: First run and wizard. Run alone with `pnpm e2e --grep @first-run`.
appHooks();

test.describe('First run and wizard', { tag: '@first-run' }, () => {
  test.describe('first run journey', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
    }); // start from a fresh install

    test('Restore from a backup asks first and opens the app on the restored days', async ({ page }) => {
      await startSample(page);
      await more(page, /Settings/);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Export my data' }).click();
      const backup = await (await download).path();
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await chooseBackup(page, backup);
      const dialog = page.getByRole('dialog', { name: 'Restore this backup?' });
      await expect(dialog).toContainText('days of training');
      await dialog.getByRole('button', { name: 'Restore' }).click();
      await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    });

    test('welcome shows the health notice, and Get started remembers the agreement', async ({ page }) => {
      const notice = page.getByRole('region', { name: 'Before you start' });
      await expect(notice).toContainText('not medical advice');
      await expect(notice).toContainText('at your own risk');
      for (const b of await page.getByRole('button').all())
        expect((await b.boundingBox())!.height, await b.innerText()).toBeGreaterThanOrEqual(48);
      expect(await page.evaluate(() => localStorage.getItem('tallylift.disclaimer'))).toBeNull();
      await page.getByRole('button', { name: 'Get started' }).click();
      const ack = JSON.parse((await page.evaluate(() => localStorage.getItem('tallylift.disclaimer')))!) as {
        version: number;
        at: string;
      };
      expect(ack.version).toBe(DISCLAIMER_VERSION);
      expect(Number.isNaN(Date.parse(ack.at))).toBe(false);
    });

    test('welcome, then the wizard is the primary choice and the others are secondary', async ({ page }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      const wizard = page.getByRole('button', { name: 'Build my split' });
      const others = ['Start empty', 'Try with sample data'].map(n => page.getByRole('button', { name: n }));
      const first = (await wizard.boundingBox())!;
      for (const o of others) expect((await o.boundingBox())!.y).toBeGreaterThan(first.y); // wizard comes first
      await expect(page.getByRole('button', { name: 'Import a shared split' })).toBeDisabled();
      await expect(page.getByText('Coming soon.')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      for (const b of await page.getByRole('button').all())
        expect((await b.boundingBox())!.height, await b.innerText()).toBeGreaterThanOrEqual(48);
      const rows = await page.locator('li').all();
      for (let i = 1; i < rows.length; i++) {
        // rows touch: one list, hairline between, no gaps
        const a = (await rows[i - 1]!.boundingBox())!,
          b = (await rows[i]!.boundingBox())!;
        expect(Math.abs(b.y - (a.y + a.height)), 'gap between rows').toBeLessThanOrEqual(1);
      }
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    });

    test('not sure yet: one full body workout of 8 exercises, replace one, land on Train with the first session ready', async ({
      page,
    }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await expect(page.getByText(/new or returning|experience|days per week/i)).toHaveCount(0);
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await expect(page.getByText('Step 2 of 3')).toBeVisible(); // choosing moves straight on
      await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();
      const picks = page.getByRole('region', { name: 'Session 1' }).getByRole('group');
      await expect(picks).toHaveCount(8);
      const names = await picks.evaluateAll(l => l.map(x => x.getAttribute('aria-label')!));
      expect(new Set(names).size).toBe(8);
      // There is no swap in place: remove an exercise, then add the one you want.
      await page.getByRole('button', { name: `Remove ${names[1]}` }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
      await expect(picks).toHaveCount(7);
      await pickExercise(page, 'Add an exercise', 'Barbell Bench Press - Medium Grip');
      await expect(picks).toHaveCount(8);
      await expect(page.getByRole('group', { name: 'Barbell Bench Press - Medium Grip' })).toBeVisible();
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByRole('region', { name: 'Sets per round' })).toContainText('chest');
      await expect(page.getByRole('region', { name: 'Notes' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.getByRole('button', { name: 'Start this split' }).click();
      await expect(page.locator('header')).toContainText('Full body');
      await expect(heading(page).first()).toContainText('Leg Press');
      await page.goto('/#/splits');
      await expect(page.getByRole('region', { name: 'Split' })).toContainText('Full body');
    });

    test('wizard keeps Save and exit out of the header, each step opens at its top, and discarding asks first', async ({
      page,
    }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await expect(page.locator('header').getByRole('link', { name: 'Save and exit' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Save and exit' })).toBeVisible();
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await expect(page.getByText('Step 2 of 3')).toBeVisible(); // the long session editor
      await page.getByRole('button', { name: 'Next' }).click();
      await expect(page.getByText('Step 3 of 3')).toBeVisible();
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      await page.getByRole('button', { name: 'Discard draft' }).click();
      const dlg = page.getByRole('dialog', { name: 'Discard this draft?' });
      await dlg.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByText('Step 3 of 3')).toBeVisible(); // nothing lost
      await page.getByRole('button', { name: 'Discard draft' }).click();
      await dlg.getByRole('button', { name: 'Discard' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await expect(page.getByRole('region', { name: 'Unfinished split' })).toHaveCount(0);
    });

    test('builder buttons are 48 px tall, 12 px apart, and 20 px before an action row', async ({ page }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await page.getByRole('radio', { name: /Build my own/ }).click();
      const box = async (l: ReturnType<Page['getByRole']>) => (await l.boundingBox())!;
      const exit = await box(page.getByRole('link', { name: 'Save and exit' }));
      const discard = await box(page.getByRole('button', { name: 'Discard draft' }));
      const next = await box(page.getByRole('button', { name: 'Next' }));
      const back = await box(page.getByRole('button', { name: 'Back' }));
      for (const b of [exit, discard, next, back]) expect(b.height).toBeGreaterThanOrEqual(48);
      expect(back.y - (next.y + next.height)).toBeCloseTo(12, 0); // buttons of one row
      expect(exit.y - (back.y + back.height)).toBeCloseTo(20, 0); // before the next action row
      expect(discard.y - (exit.y + exit.height)).toBeCloseTo(12, 0);
    });

    for (const leftHanded of [false, true]) {
      test(`in phone landscape the builder footer scrolls with the page, its rows side by side (#760, ${leftHanded ? 'left-handed' : 'right-handed'})`, async ({
        page,
      }) => {
        await page.evaluate(
          lh => localStorage.setItem('tallylift.settings', JSON.stringify(lh ? { leftHanded: true } : {})),
          leftHanded,
        );
        await page.reload();
        await page.setViewportSize({ width: 740, height: 360 });
        await page.getByRole('button', { name: 'Get started' }).click();
        await page.getByRole('button', { name: 'Build my split' }).click();
        await page.getByRole('radio', { name: /Build my own/ }).click();
        const footer = page.locator('.tl-Builder__footer');
        expect(await footer.evaluate(el => getComputedStyle(el).position)).toBe('static');
        // Step 1 has no Back and Next: go on to step 2 so all four footer buttons exist.
        await page.getByRole('button', { name: 'Next' }).click();
        const buttons = [
          page.getByRole('button', { name: 'Back' }),
          page.getByRole('button', { name: 'Next' }),
          page.getByRole('button', { name: 'Discard draft' }),
          page.getByRole('link', { name: 'Save and exit' }),
        ];
        await buttons[0]!.scrollIntoViewIfNeeded();
        const boxes = await Promise.all(buttons.map(async b => (await b.boundingBox())!));
        const ys = boxes.map(b => b.y);
        expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(boxes[0]!.height); // one row of four, not two rows
        await page.setViewportSize({ width: 360, height: 740 });
        expect(await footer.evaluate(el => getComputedStyle(el).position)).toBe('sticky');
      });
    }

    test('start empty opens the app with no program', async ({ page }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Start empty' }).click();
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await page.goto('/#/splits');
      await expect(page.getByText(/No sessions yet/)).toBeVisible();
    });

    for (const mode of ['dark', 'left-handed'] as const) {
      test(`first-run screens fit at 360 px (${mode})`, async ({ page }) => {
        await page.evaluate(
          m =>
            localStorage.setItem(
              'tallylift.settings',
              JSON.stringify(m === 'dark' ? { theme: 'dark' } : { leftHanded: true }),
            ),
          mode,
        );
        await page.reload();
        await page.getByRole('button', { name: 'Get started' }).click();
        await page.getByRole('button', { name: 'Build my split' }).click();
        await page.getByRole('radio', { name: /Build my own/ }).click();
        // Read every measurement in one page.evaluate, after the step has rendered: a locator list from
        // `.all()` re-resolves each `.nth()` lazily, so a re-render in between left it waiting for a button
        // that was gone.
        const measure = () =>
          page.evaluate(() => ({
            width: document.documentElement.scrollWidth,
            heights: [...document.querySelectorAll('button, [role="button"]')]
              .filter(b => b.checkVisibility())
              .map(b => b.getBoundingClientRect().height),
          }));
        for (const step of ['Step 2 of 4', 'Step 3 of 4']) {
          await expect(page.getByText(step)).toBeVisible();
          const { width, heights } = await measure();
          expect(width).toBeLessThanOrEqual(360);
          for (const h of heights) expect(h).toBeGreaterThanOrEqual(48);
          if (step === 'Step 2 of 4') await page.getByRole('button', { name: 'Next' }).click();
        }
      });
    }
  });

  test.describe('after the wizard', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
    });
    const wizard = async (page: Page) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Start this split' }).click();
      await expect(heading(page).first()).toBeVisible();
    };

    test('a hint shows until the first set is logged, then an optional profile card that can be dismissed', async ({
      page,
    }) => {
      await wizard(page);
      await expect(page.getByRole('note', { name: 'First session hint' })).toContainText('placeholders');
      await expect(page.getByRole('region', { name: 'About you' })).toHaveCount(0);
      await page.getByRole('button', { name: /^Log set 1/ }).click();
      await expect(page.getByRole('note', { name: 'First session hint' })).toHaveCount(0);
      const card = page.getByRole('region', { name: 'About you' });
      await expect(card).toContainText('Optional');
      for (const b of await card.getByRole('link').all())
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      await card.getByRole('button', { name: 'Not now' }).click();
      await expect(card).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('region', { name: 'About you' })).toHaveCount(0); // stays dismissed
      await expect(page.getByRole('note', { name: 'First session hint' })).toHaveCount(0);
    });

    test('the card leads to the profile form and disappears once something is filled in', async ({ page }) => {
      await wizard(page);
      await page.getByRole('button', { name: /^Log set 1/ }).click();
      await page.getByRole('link', { name: 'Add bodyweight' }).click();
      await expect(page.locator('header')).toContainText('Add bodyweight');
      await page.getByLabel('Weight (kg)').fill('80');
      await page.getByRole('button', { name: 'Add entry' }).click();
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Train' }).click();
      await expect(page.getByRole('region', { name: 'About you' })).toHaveCount(0);
    });

    test('empty start: Today points to the next step; sample data shows no first-run hints', async ({ page }) => {
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Start empty' }).click();
      await expect(page.getByText('Nothing planned yet')).toBeVisible();
      await expect(page.getByRole('link')).toHaveText([
        /^$/, // the title bar's calendar, an icon
        /^Build my split$/,
        /^Log a workout$/,
        /^Train$/,
        /^Results$/,
        /^More$/,
      ]); // two next steps, not four that overlap
      await expect(page.getByRole('link').first()).toHaveAccessibleName('Calendar');
      await page.getByRole('link', { name: 'Log a workout' }).click();
      await expect(page.locator('header')).toContainText('Log a workout');
      await page.goto('/#/history');
      await expect(page.getByRole('link', { name: 'Go to Train' })).toBeVisible();
      await page.goto('/#/splits/new');
      await page.getByLabel('Name', { exact: true }).fill('Day one');
      await page.getByRole('button', { name: 'Add session' }).click();
      await expect(page.getByRole('heading', { name: 'No exercises yet' })).toBeVisible();
      // sample data: none of the first-run cards
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await startSample(page);
      await expect(page.getByRole('note', { name: 'First session hint' })).toHaveCount(0);
    });

    test('units follow the device region until you choose', async ({ browser }) => {
      for (const [locale, text] of [
        ['en-US', 'lb'],
        ['en-GB', 'kg'],
      ] as const) {
        const page = await (await browser.newContext({ locale, viewport: { width: 360, height: 740 } })).newPage();
        await page.goto('/');
        await startSample(page);
        await expect(page.getByText(new RegExp(`Weights in ${text}`))).toBeVisible();
        await page.close();
      }
    });
  });
});
