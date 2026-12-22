// Shared helpers for the e2e specs. Each spec covers one silo (see the tag in its describe).
import { expect, test, type Page } from '@playwright/test';

// Sample data: planned day 2026-12-11 with Underhand Lat Pulldown (3 sets) and Cable Curl (2 sets).
export const chip = (page: Page, n: number) => page.locator('ol[aria-label=Exercises] > li').nth(n - 1);
/** Open a screen listed under More: through the More screen under 1024 px, straight from the sidebar from 1024 px. */
export const more = async (page: Page, link: string | RegExp) => {
  const nav = page.getByRole('navigation', { name: 'Main' });
  await nav.getByRole('link').first().waitFor(); // the bar or the sidebar is there before we pick one
  const tab = nav.getByRole('link', { name: 'More', exact: true });
  if (await tab.count()) {
    await tab.click();
    await page.getByRole('main').getByRole('link', { name: link }).click();
  } else {
    await nav.getByRole('link', { name: link }).click();
  }
};
/**
 * The exercise Filter sheet, found by its label or title instead of its role: the bottom drawer is sometimes exposed with
 * aria-hidden (#218), which hides it and everything in it from role queries. Use getByRole again once #218 is fixed.
 */
export const filterSheet = (page: Page) =>
  page.locator('[role="dialog"][aria-label="Filter exercises"], [role="dialog"]:has(h2:text("Filter exercises"))');
/** Any sheet or dialog by its title, for the same reason as filterSheet (#218): role queries can miss the bottom drawer. */
export const sheet = (page: Page, title: string) =>
  page.locator(`[role="dialog"][aria-label="${title}"], [role="dialog"]:has(h2:text("${title}"))`);
export const openEx = (page: Page, n: number) => chip(page, n).getByRole('button').first().click();
export const heading = (page: Page) => page.locator('h3');
export const setRow = (page: Page, n: number) => page.locator('table tbody tr').nth(n - 1);

/** Welcome, Get started, then the sample data. */
export const startSample = async (page: Page) => {
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Try with sample data' }).click();
};

let errors: string[] = [];
/** For a test that expects a console error (e.g. it aborts the app script on purpose). */
export const clearErrors = () => {
  errors = [];
};

/** Call once at the top of a spec: every test starts on the sample data, and none may leave a console error behind. */
export function appHooks() {
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/');
    await startSample(page);
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
  });
  test.afterEach(() => expect(errors).toEqual([]));
}

/**
 * The page's full height in whole pixels, once it has stopped changing. The layout height is fractional (1498.94 px) and
 * can still be settling (fonts, charts) when it is first read, so two captures in one job could disagree by a few pixels.
 * Reads scrollHeight (already rounded, so existing baselines keep their size) after two frames, until two reads in a row match.
 */
export const settledPageHeight = async (page: Page) => {
  const read = () =>
    page.evaluate(
      () =>
        new Promise<number>(resolve =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              resolve(document.documentElement.scrollHeight);
            }),
          ),
        ),
    );
  await page.evaluate(() => document.fonts.ready);
  let previous = await read();
  for (let i = 0; i < 20; i++) {
    const next = await read();
    if (next === previous) return next;
    previous = next;
  }
  return previous;
};

/**
 * Grow the window to the page's height instead of using fullPage, which would paint a fixed bottom bar in the middle of a
 * long page. The height is measured once, settled, before the resize: a layout sized to 100vh would keep growing with the
 * window, so never loop around the resize.
 */
export const fitWindowToPage = async (page: Page) => {
  const viewport = page.viewportSize()!;
  const height = await settledPageHeight(page);
  await page.setViewportSize({ width: viewport.width, height: Math.max(viewport.height, height) });
};
