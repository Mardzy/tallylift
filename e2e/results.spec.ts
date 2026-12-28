import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { makeBigSample } from '../scripts/make-big-sample.ts';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { appHooks } from './helpers';

// Silo: Results and past days. Run alone with `pnpm e2e --grep @results`.
appHooks();

/** A logged day's row link in the Results list (a row is named by its session, so find it by where it goes). */
const dayLink = (page: Page, day: string) => page.getByRole('main').locator(`a[href="#/history/${day}"]`).first();

test.describe('Results and past days', { tag: '@results' }, () => {
  test.describe('past days and the active tab', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

    test('a day opened from Results is a past workout under Results, with a way back to Results', async ({ page }) => {
      await nav(page).getByRole('link', { name: 'Results' }).click();
      await dayLink(page, '2026-12-08').click();
      await expect(page).toHaveURL(/#\/history\/2026-12-08$/);
      await expect(nav(page).getByRole('link', { name: 'Results' })).toHaveAttribute('aria-current', 'page');
      await expect(nav(page).getByRole('link', { name: 'Train' })).not.toHaveAttribute('aria-current', 'page');
      await expect(page.locator('header').first()).toContainText("Dec. 8 '26"); // the title bar, with Back to Results
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('data-href', '#/history');
      await expect(page.getByRole('region', { name: 'Past workout' })).toContainText("Dec. 8 '26");
      await expect(page.getByLabel('Day')).toHaveCount(0);
      await expect(page.getByRole('link', { name: "Back to today's workout" })).toHaveCount(0);
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/history$/);
    });

    test('a day with an exercise name the list does not have still opens, under that name (#924)', async ({ page }) => {
      const read = (path: string) => readFileSync(new URL(`../sample-data/${path}`, import.meta.url), 'utf8');
      const day = 'athletes/sam/log/2026-12-08.md';
      const demo = {
        '.coach.json': '{"default_athlete":"sam"}',
        'exercises.md': read('exercises.md'),
        [day]: read(day).replaceAll('Cable Curl', 'Cabel Curl'),
      };
      await page.addInitScript(files => localStorage.setItem('tallylift.demoFiles', files), JSON.stringify(demo));
      await page.goto('/#/history/2026-12-08');
      await page.reload();
      await expect(page.getByRole('region', { name: 'Past workout' })).toContainText('Cabel Curl');
    });

    test('the Today tab always returns to the active workout, even from a past day', async ({ page }) => {
      await page.goto('/#/history/2026-12-04');
      await expect(page.getByRole('region', { name: 'Past workout' })).toBeVisible();
      await nav(page).getByRole('link', { name: 'Train' }).click();
      await expect(page.getByText('Friday 11 December')).toBeVisible(); // Train shows the day under its title
      await page.reload();
      await expect(page.getByText('Friday 11 December')).toBeVisible(); // Train shows the day under its title; a picked day is not remembered
    });

    test('the highlighted tab matches where you are', async ({ page }) => {
      const more = nav(page).getByRole('link', { name: 'More', exact: true });
      for (const [hash, on] of [
        ['today', 'Train'],
        ['history', 'Results'],
        ['exercises/Cable%20Curl', 'More'],
        ['splits/new', 'More'],
        ['build', 'More'],
        ['profile/edit', 'More'],
        ['oneoff', 'Train'],
      ] as const) {
        await page.goto(`/#/${hash}`);
        for (const name of ['Train', 'Results']) {
          const l = nav(page).getByRole('link', { name });
          if (on === name) await expect(l).toHaveAttribute('aria-current', 'page');
          else await expect(l).not.toHaveAttribute('aria-current', 'page');
        }
        if (on === 'More') await expect(more).toHaveAttribute('aria-current', 'page');
        else await expect(more).not.toHaveAttribute('aria-current', 'page');
      }
    });

    test('a day that does not exist offers the way back', async ({ page }) => {
      await page.goto('/#/history/2020-01-01');
      await expect(page.getByRole('main')).toContainText('There is no workout logged on');
      await page.getByRole('link', { name: 'Back to Results' }).click();
      await expect(page).toHaveURL(/#\/history$/);
    });
  });

  test.describe('list and detail from 1024 px', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/history');
    });

    test('the list and the picked day sit side by side, and picking another replaces the detail without Back', async ({
      page,
    }) => {
      await expect(page.getByText('Pick a day to see its sets.')).toBeVisible();
      await dayLink(page, '2026-12-08').click();
      await expect(page).toHaveURL(/#\/history\/2026-12-08$/);
      await expect(page.getByRole('region', { name: 'Past workout' })).toContainText("Dec. 8 '26");
      const list = await page.getByRole('heading', { name: 'Dec. 2026' }).boundingBox();
      const detail = await page.getByRole('region', { name: 'Past workout' }).boundingBox();
      expect(list!.x + list!.width).toBeLessThanOrEqual(detail!.x);
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0);
      await dayLink(page, '2026-12-04').click();
      await expect(page.getByRole('region', { name: 'Past workout' })).toContainText("Dec. 4 '26");
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0);
      await expect(dayLink(page, '2026-12-04')).toHaveAttribute('aria-current', 'page');
      await expect(dayLink(page, '2026-12-08')).not.toHaveAttribute('aria-current', 'page');
    });

    test('a review opens beside the list without Back', async ({ page }) => {
      await page.getByRole('link', { name: 'Week 50, 2026' }).click();
      await expect(page).toHaveURL(/#\/history\/review\/2026-W50$/);
      await expect(page.getByRole('region', { name: 'Lifts' })).toBeVisible();
      const list = await page.getByRole('heading', { name: 'Dec. 2026' }).boundingBox();
      const detail = await page.getByRole('article').boundingBox();
      expect(list!.x + list!.width).toBeLessThanOrEqual(detail!.x);
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0);
    });
  });

  test.describe('the list and the review', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('Personal records and weekly sets open from Results and Back returns there', async ({ page }) => {
      await page.goto('/#/history');
      await page.getByRole('link', { name: /^Personal records/ }).click();
      await expect(page).toHaveURL(/#\/history\/records$/);
      await expect(
        page
          .getByRole('main')
          .getByText(/^Heaviest /)
          .first(),
      ).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await page.getByRole('link', { name: /^Weekly sets per muscle/ }).click();
      await expect(page).toHaveURL(/#\/history\/volume$/);
      await expect(
        page
          .getByRole('main')
          .getByRole('heading', { name: /^Week of / })
          .first(),
      ).toBeVisible();
    });

    test('Results lists the weekly review, then the days newest first under a month header', async ({ page }) => {
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' }).click();
      await expect(page).toHaveURL(/#\/history$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Week 50, 2026' })).toHaveAttribute(
        'href',
        '#/history/review/2026-W50',
      );
      await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
        'Progress',
        'Weekly reviews',
        'Dec. 2026',
      ]);
      const days = page.getByRole('main').locator('a[href^="#/history/2026"], a[href="#/history/2026-12-11"]');
      await expect(days.evaluateAll(els => els.map(e => e.getAttribute('href')))).resolves.toEqual([
        '#/history/2026-12-11',
        '#/history/2026-12-08',
        '#/history/2026-12-04',
      ]);
      await expect(page.getByText(/^Dec\. 8 '26 · 5 sets$/)).toBeVisible();
    });

    test('a planned day for today with no sets says Planned (not Not done) and Log it now opens it', async ({
      page,
    }) => {
      await page.goto('/#/history');
      await expect(page.getByText("Dec. 11 '26 · Planned")).toBeVisible();
      await expect(page.getByRole('button', { name: /^Bump/ })).toHaveCount(0);
      await page.getByRole('link', { name: /^Log it now/ }).click();
      await expect(page).toHaveURL(/#\/history\/2026-12-11$/);
      await expect(page.getByRole('region', { name: 'Past workout' })).toBeVisible();
    });

    test('every row and button is at least 48 px tall, with no sideways scroll', async ({ page }) => {
      await page.goto('/#/history');
      await expect(page.getByText("Dec. 11 '26 · Planned")).toBeVisible();
      for (const el of await page.getByRole('main').locator('li').all())
        expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      for (const el of await page
        .getByRole('main')
        .getByRole('link', { name: /^Log it now/ })
        .all())
        expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    });

    test('an empty data folder shows Nothing logged yet and a way to Train', async ({ page }) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await page.reload();
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Start empty' }).click();
      await page.goto('/#/history');
      await expect(page.getByText('Nothing logged yet')).toBeVisible();
      await page.getByRole('link', { name: 'Go to Train' }).click();
      await expect(page).toHaveURL(/#\/today$/);
    });

    test('a review opens from Results, shows the period, lifts and decisions, and goes back', async ({ page }) => {
      await page.goto('/#/history');
      await page.getByRole('link', { name: 'Week 50, 2026' }).click();
      await expect(page).toHaveURL(/#\/history\/review\/2026-W50$/);
      await expect(
        page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' }),
      ).toHaveAttribute('aria-current', 'page');
      await expect(page.getByRole('heading', { level: 1, name: 'Week 50, 2026' })).toBeVisible();
      const review = page.getByRole('article');
      await expect(review).toContainText('1 Dec – 10 Dec 2026');
      await expect(review).toContainText('2 sessions');
      await expect(review).toContainText('2 exercises');
      await expect(page.getByText(/^Grew:/)).toBeVisible();
      const lifts = page.getByRole('region', { name: 'Lifts' });
      await expect(lifts).toBeVisible(); // on a phone too
      await expect(lifts).toContainText('Underhand Lat Pulldown');
      await expect(lifts).toContainText('60 × 10');
      await expect(lifts.getByText('Up')).toHaveCount(2);
      await expect(page.getByText('applied 2026-12-10')).toBeVisible();
      await expect(page.getByText('undecided')).toBeVisible();
      const report = page.getByRole('button', { name: 'Full stats report' });
      expect((await report.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      await report.click();
      await expect(page.getByText('e1RM 80.0 kg')).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/history$/);
      await expect(page.getByRole('heading', { name: 'Dec. 2026' })).toBeVisible();
    });

    test('a review opened cold (reload) shows its page without sideways scroll', async ({ page }) => {
      await page.goto('/#/history/review/2026-W50');
      await page.reload();
      await expect(page.getByRole('region', { name: 'Lifts' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        page.viewportSize()!.width,
      );
    });

    test('a review with the full stats report open stays as wide as the screen (#770)', async ({ page }) => {
      await page.goto('/#/history/review/2026-W50');
      await page.getByRole('button', { name: 'Full stats report' }).click();
      await expect(page.getByText('e1RM 80.0 kg')).toBeVisible();
      const width = page.viewportSize()!.width;
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const right = await page.getByRole('article').evaluate(el => el.getBoundingClientRect().right);
      expect(right).toBeLessThanOrEqual(width);
    });

    test('a review that does not exist says so and offers the way back', async ({ page }) => {
      await page.goto('/#/history/review/1999-W01');
      await expect(page.getByText('There is no review "1999-W01".')).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/history$/);
    });
  });

  test.describe('a long history is drawn in pages', () => {
    // Three years of made-up training in the browser demo's in-memory files (see the performance check in train.spec.ts).
    const files = makeBigSample({ weeks: 60 });
    const days = Object.keys(files)
      .filter(p => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(p))
      .map(p => /(\d{4}-\d{2}-\d{2})\.md$/.exec(p)![1]!)
      .sort();
    const oldest = days[0]!;
    const months = (page: Page) =>
      page
        .getByRole('main')
        .getByRole('list')
        .filter({ has: page.locator("a[href^='#/history/20']") });
    const seed = (page: Page) =>
      page.addInitScript(
        ({ demo, ack }) => {
          localStorage.setItem('tallylift.disclaimer', ack);
          localStorage.setItem('tallylift.dataDir', '(browser demo, in memory)');
          localStorage.setItem('tallylift.demoFiles', JSON.stringify(demo));
        },
        { demo: files, ack: JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T00:00:00.000Z' }) },
      );
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await seed(page);
    });
    /** appHooks has already started the sample in this page, so go to the hash and reload to apply the seeded folder. */
    const open = async (page: Page, hash: string) => {
      await page.goto(`/#/${hash}`);
      await page.reload();
    };

    test('the newest three months show first and Show earlier months adds three more, down to the last', async ({
      page,
    }) => {
      await open(page, 'history');
      await expect(months(page)).toHaveCount(3);
      await expect(page.getByRole('status').filter({ hasText: 'months' })).toContainText(/Showing 3 of \d+ months/);
      const more = page.getByRole('button', { name: 'Show earlier months' });
      await more.click();
      await expect(months(page)).toHaveCount(6);
      while (await more.count()) await more.click();
      await expect(dayLink(page, oldest)).toBeVisible();
      await expect(page.getByRole('status').filter({ hasText: 'months' })).toBeFocused(); // the button went away: focus stays on the page
    });

    test('a day opened by link is drawn and highlighted, and the next press still adds months', async ({ page }) => {
      // The newest day of the sixth month, newest first: six months are drawn at once, and 14 exist.
      const sixth = [...new Set(days.map(d => d.slice(0, 7)))].sort().reverse()[5]!;
      const picked = days.filter(d => d.startsWith(sixth)).at(-1)!;
      await page.setViewportSize({ width: 1280, height: 800 }); // the list and the day sit side by side
      await open(page, `history/${picked}`);
      await expect(dayLink(page, picked)).toHaveAttribute('aria-current', 'page');
      await expect(months(page)).toHaveCount(6);
      await page.getByRole('button', { name: 'Show earlier months' }).click();
      await expect(months(page)).toHaveCount(9);
    });

    test('Show earlier reviews adds four more', async ({ page }) => {
      await open(page, 'history');
      const reviews = page.getByRole('main').locator("a[href^='#/history/review/']");
      await expect(reviews).toHaveCount(4);
      await page.getByRole('button', { name: 'Show earlier reviews' }).click();
      await expect(reviews).toHaveCount(8);
    });
  });
});
