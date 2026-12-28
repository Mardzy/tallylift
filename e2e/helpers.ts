// Shared helpers for the e2e specs. Each spec covers one silo (see the tag in its describe).
import { expect, test, type FileChooser, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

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
/** The exercise Filter sheet, found by its role like any dialog. */
export const filterSheet = (page: Page) => page.getByRole('dialog', { name: 'Filter exercises' });
/** Any sheet or dialog by its title. */
export const sheet = (page: Page, title: string) => page.getByRole('dialog', { name: title });
export const openEx = (page: Page, n: number) => chip(page, n).getByRole('button').first().click();
/** The current exercise's name: the h2 inside the current-step row, so the h2 cards never match. */
export const heading = (page: Page) => page.locator('[aria-current="step"] h2');
export const setRow = (page: Page, n: number) => page.locator('table tbody tr').nth(n - 1);

/** Welcome, Get started, then the sample data. */
export const startSample = async (page: Page) => {
  await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByRole('button', { name: 'Try with sample data' }).click();
};

/** Press Restore from a backup and answer the system's file chooser. */
export const chooseBackup = async (page: Page, file: Parameters<FileChooser['setFiles']>[0]) => {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Restore from a backup' }).click();
  await (await chooser).setFiles(file);
};

/**
 * Make the next screen that sorts exercises throw while it renders, then open it: the app's crash screen shows.
 * The error has a fixed one-line stack so screenshots of the diagnostics never change between builds.
 */
export const forceCrash = async (page: Page) => {
  await page.evaluate(() => {
    String.prototype.localeCompare = () => {
      throw Object.assign(new Error('Forced by the test'), { stack: 'Error: Forced by the test' });
    };
  });
  await page.goto('/#/exercises');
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
    // The sample data's planned day is 2026-12-11. On the real clock that day is long past, and Train moves a missed plan
    // to today (#577); freeze the clock on it so every spec starts on the day the sample is about.
    await page.clock.setFixedTime(new Date('2026-12-11T09:00:00'));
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

/**
 * Pick an exercise from a searchable exercise picker (a combobox with this label): type part of the name, then take
 * the option that is exactly `name`, or the first match when `name` is left out. `how` is click or tap.
 */
export const pickExercise = async (page: Page, label: string, name: string, how: 'click' | 'tap' = 'click') => {
  const box = page.getByRole('combobox', { name: label });
  await box[how]();
  await box.pressSequentially(name);
  await page.getByRole('option', { name, exact: true })[how]();
};

/** The first exercise a searchable picker offers. */
export const pickFirstExercise = async (page: Page, label: string, index = 0) => {
  const box = page.getByRole('combobox', { name: label }).nth(index);
  await box.click();
  await page.getByRole('listbox', { name: label }).getByRole('option').first().click();
};

/** The app's version, read from package.json the way the build does (an import of the JSON file needs an attribute under Playwright's loader). */
export const APP_VERSION: string = (
  JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
).version;
