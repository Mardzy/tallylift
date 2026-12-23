import { expect, test, type Page } from '@playwright/test';
import { makeBigSample } from '../scripts/make-big-sample.ts';
import { more } from './helpers';
import { BUDGET_MS, CPU_SLOWDOWN } from './perf-budgets';

// Performance check (#312): the app on two years of made-up training (scripts/make-big-sample.ts) with the CPU slowed
// down, timed against the budgets in e2e/perf-budgets.ts. Run alone with `pnpm e2e --grep @perf`; how to read the
// numbers is in docs/development.md#performance-check.
// PERF_WEEKS=2 runs the same timings on a small folder, to tell what the data costs from what the app costs.
const files = makeBigSample({ weeks: Number(process.env.PERF_WEEKS ?? 104) });
const days = Object.keys(files)
  .filter(p => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(p))
  .sort();
const newest = /(\d{4}-\d{2}-\d{2})\.md$/.exec(days.at(-1)!)![1]!;
const oldest = /(\d{4}-\d{2}-\d{2})\.md$/.exec(days[0]!)![1]!;

/** The time the page takes to do `what`, in milliseconds, from the action to the screen being there. */
async function time(what: () => Promise<unknown>, ready: () => Promise<unknown>): Promise<number> {
  const start = performance.now();
  await what();
  await ready();
  return Math.round(performance.now() - start);
}

test.describe('Performance with two years of data', { tag: '@perf' }, () => {
  // The dev server compiles each module the first time a browser asks for it. Visit every screen once, unthrottled,
  // so the timed runs measure the app and not Vite.
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    for (const hash of ['', '#/history', `#/history/${oldest}`, '#/exercises', '#/more']) {
      await page.goto(`/${hash}`);
      await page.waitForLoadState('networkidle');
    }
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${newest}T20:00:00Z`));
    // The browser demo keeps its files in localStorage; seed them the way the app saves them (useDataFolderStore.ts).
    await page.addInitScript(demo => {
      localStorage.setItem('tallylift.disclaimer', JSON.stringify({ version: 1, at: '2026-12-01T00:00:00.000Z' }));
      localStorage.setItem('tallylift.dataDir', '(browser demo, in memory)');
      localStorage.setItem('tallylift.demoFiles', JSON.stringify(demo));
    }, files);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  });

  const report = (name: string, ms: number) =>
    test.info().annotations.push({ type: 'perf', description: `${name}: ${ms} ms` });
  const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

  test('cold start to Train', async ({ page }) => {
    const ms = await time(
      () => page.goto('/'),
      () => expect(page.locator('h3')).toBeVisible(),
    );
    report('cold start to Train', ms);
    expect(ms).toBeLessThan(BUDGET_MS.coldStart);
  });

  test('Results with the whole history', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h3')).toBeVisible();
    const ms = await time(
      () => nav(page).getByRole('link', { name: 'Results' }).click(),
      () => expect(page.getByRole('main').locator(`a[href="#/history/${newest}"]`).first()).toBeVisible(),
    );
    report('open Results', ms);
    expect(ms).toBeLessThan(BUDGET_MS.results);
  });

  test('a day from two years ago', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h3')).toBeVisible();
    const ms = await time(
      () => page.evaluate(day => (location.hash = `#/history/${day}`), oldest),
      () => expect(page.getByRole('region', { name: 'Past workout' })).toBeVisible(),
    );
    report('open an old day', ms);
    expect(ms).toBeLessThan(BUDGET_MS.oldDay);
  });

  test('the exercise library', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h3')).toBeVisible();
    const ms = await time(
      () => more(page, /^Exercises/),
      () => expect(page.getByRole('status').filter({ hasText: 'exercises' })).toContainText(/\d+ of \d+ exercises/),
    );
    report('open the exercise library', ms);
    expect(ms).toBeLessThan(BUDGET_MS.library);
  });
});
