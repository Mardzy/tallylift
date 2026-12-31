import { expect, test, type Page } from '@playwright/test';
import { makeBigSample } from '../scripts/make-big-sample.ts';
import { DISCLAIMER_VERSION } from '../src/shared/storage/disclaimerAck';
import { BUDGET_MS, CPU_SLOWDOWN } from './perf-budgets';
import { chip, filterSheet, more, openEx, heading, setRow, sheet, appHooks, pickExercise } from './helpers';

// Silo: Train: log a workout. Run alone with `pnpm e2e --grep @train`.
//
// "Working as expected" checklist for a real gym session (draft from current behaviour, for Paul to edit).
// Each test name starts with its checklist number, so `--grep "T7 "` runs one item.
//  T1  Train opens on today's session at the first unfinished exercise, targets prefilled, number keypads
//  T2  It looks like the app: session header, Last/Today table, rules, "x/y done"; no empty Last column
//  T3  Log set saves, says so, stays on the exercise and moves to its next set
//  T4  The set is written to the day's log file under "## Actual", in kg
//  T5  − and + adjust weight (2.5 kg) and reps (1)
//  T6  A bad entry can't be saved; bodyweight loads like BW or BW+10 can
//  T7  A quick double tap on Log set logs one set, not two
//  T8  After the planned sets you can log an extra set, prefilled from the set before
//  T9  Tap a logged set to edit it, cancel the edit, or delete it
//  T10 If a save fails, you see "Not saved" and what you typed is kept
//  T11 Switch exercises freely, in any order
//  T12 Mark an exercise done by hand, and reopen it; "Next: <exercise>" takes you on
//  T13 Logging every set, or marking every exercise done, ends on a quiet "Session complete"
//  T14 Sets, the open exercise and the tab survive closing and reopening the app
//  T15 The "Saved" message goes away on its own
//  T16 Controls are thumb-sized at 360 px; left-handed mirrors the actions
//  T17 An earlier day opened from Results is a past workout, with a way back to Results; a day with no workout says so
//  T18 The day after a finished session, Train offers the next one in the rotation (written only on a tap)
//  T19 Once sets are logged today, the session can't be swapped or replaced by a one-off
//  T20 Quick add logs a set on any day
//  T21 After Log set a rest timer counts up next to the next set; Undo takes the set back
//  T22 Every button on Train is 48 px tall
//  T23 The … menu holds Different session, Log a workout and Overview; the title bar has the session name and a calendar
//  T24 The calendar shows the month; a logged past day opens in Results
//  T25 Overview lists every exercise and the rules, with Back to Train
//  T26 From 1024 px the exercises are on the left and the open one, with its entry, on the right
//  T27 Phone landscape: a compact title bar, and the entry beside the set table
//  T28 Doing a different session leaves the one that was due as Next up (bump, don't skip)
//  T29 Log a workout: Back and Cancel go to Train, a copy fills the rows, every button is 48 px tall
//  T30 Add activity: name, minutes, calories and notes are saved under the day's Cardio; a bad entry is refused
//  T31 A name used before is one tap in Add activity: it fills minutes and calories from the last time
//  T32 A day's activities are listed on its Results page; a cardio-only day opens with activities only
//  T33 An activity can be deleted from its day, with Undo bringing it back
//  T34 A plan whose day passed moves to the next free day when Train opens (bump, don't skip, #577)
//  T35 An activity planned on a day with a planned session moves that session to the next day (#572)
//  T36 Starting a session early moves its planned day to today (#878)
//  T37 A note on an exercise and on a set is saved with the day and shows on Train (#964)
//  T38 Swap an exercise with no sets, or add one, for this workout only (#967)
//  T30 (c to g) Planning from the calendar: one day or several weeks, with Undo (#875, #877)
//  T39 Voice workout is reachable only with its feature flag on (#1029)
appHooks();

/** A day after the frozen "today" (Fri 11 Dec), as the calendar names it: Wed 16 Dec. */
const AHEAD = { date: '2026-12-16', name: '16, Wed' };

/** Open the calendar from Train, pick a day ahead and plan `session` on it in one tap (#875). */
async function planFromCalendar(page: Page, session: string) {
  await page.getByRole('link', { name: 'Calendar' }).click();
  await page.getByRole('button', { name: AHEAD.name }).click();
  await page.getByRole('button', { name: `Plan ${session}` }).click();
  await expect(page.getByRole('button', { name: `16 ${session} planned, Wed` })).toBeVisible();
  return AHEAD.date;
}

/** A day's log file in the browser demo, or '' when there is none. */
const dayFile = (page: Page, date: string) =>
  page.evaluate(d => {
    const all = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return all[Object.keys(all).find(k => k.endsWith(`/log/${d}.md`)) ?? ''] ?? '';
  }, date);

/**
 * The `## Actual` section of the sample session's day, as written to the browser demo's files. The sample plan is dated
 * 2026-12-11; on the real clock that date has passed, so Train moves the plan to today (#577): the day is the newest
 * log file with a plan.
 */
const actual = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    const day = Object.keys(files)
      .filter(k => /\/log\/[\d-]+\.md$/.test(k) && files[k]!.includes('## Plan'))
      .sort()
      .at(-1);
    return (day ? files[day]! : '').split('## Actual')[1]?.split(/^## /m)[0] ?? '';
  });

test.describe('Train: log a workout', { tag: '@train' }, () => {
  test('T39 voice workout stays hidden until its flag is on', async ({ page }) => {
    await page.goto('/#/today/voice');
    await expect(heading(page)).toContainText('Underhand Lat Pulldown'); // Train, not the hidden screen
    await page.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByRole('menuitem', { name: 'Voice workout' })).toHaveCount(0);
    await page.evaluate(() =>
      localStorage.setItem('tallylift.flags', '{"state":{"overrides":{"voiceWorkout":true}},"version":1}'),
    );
    await page.reload();
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Voice workout' }).click();
    await expect(page.getByRole('heading', { name: 'Voice workout' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Underhand Lat Pulldown, set 1');
  });

  test('T2 looks like the app: session header, Last/Today/Did table, rules, credit', async ({ page }) => {
    await expect(page.locator('header')).toBeVisible();
    await expect(heading(page)).toBeVisible();
    for (const col of ['Set', 'Last', 'Today'])
      await expect(page.getByRole('columnheader', { name: new RegExp(col) })).toBeVisible();
    await expect(page.locator('table thead th')).toHaveCount(3); // Set | Last | Today, no separate tiny "Did" column
    await expect(page.locator('ol[aria-label=Exercises]').getByText('30 s rest')).toBeVisible();
    await expect(page.getByText('10 clean reps on a set moves it up')).toBeVisible(); // the split's own rules
    await expect(page.getByText('Inspired by')).toHaveCount(0); // the credit lives in About and credits
    await expect(page.getByText(/\d\/2 done/)).toBeVisible();
  });

  test('T2 no empty Last column when there is no history; Done tag instead of Now once finished', async ({ page }) => {
    await page.goto('/#/history/2026-12-04'); // oldest day: nothing before it
    await page.locator('ol[aria-label=Exercises] button').first().click(); // fully logged: none starts open
    await expect(page.locator('table thead th')).toHaveCount(2);
    await expect(page.getByRole('columnheader', { name: /Last/ })).toHaveCount(0);
    await expect(page.getByText('✓ Done')).toBeVisible(); // 12-04 was fully logged
    await expect(page.getByText('Now', { exact: true })).toHaveCount(0);
    await page.goto('/#/today');
    await expect(page.getByText('Now', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Mark exercise done' }).click();
    await expect(page.getByText('✓ Done')).toBeVisible();
    await expect(page.getByText('Now', { exact: true })).toHaveCount(0);
  });

  test('T1 opening Train does not scroll the page (#605)', async ({ page }) => {
    await expect(heading(page)).toBeVisible();
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('T1 opening another exercise brings its card above the tab bar (#605)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openEx(page, 2);
    const done = page.getByRole('button', { name: 'Mark exercise done' });
    await expect(done).toBeInViewport({ ratio: 1 });
    const nav = await page.getByRole('navigation', { name: 'Main' }).boundingBox();
    const button = await done.boundingBox();
    expect(button!.y + button!.height).toBeLessThanOrEqual(nav!.y);
  });

  test("T1 opens on today's session with targets prefilled and number keypads", async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Pull A' })).toBeVisible();
    await expect(chip(page, 1)).toContainText('0/3');
    await expect(page.getByLabel('Weight (kg)', { exact: true })).toHaveValue('62.5');
    await expect(page.getByLabel('Reps', { exact: true })).toHaveValue('8');
    await expect(page.getByLabel('Weight (kg)', { exact: true })).toHaveAttribute('inputmode', 'decimal');
    await expect(page.getByLabel('Reps', { exact: true })).toHaveAttribute('inputmode', 'numeric');
  });

  test('T38 swaps an exercise and adds one, on this day only (#967)', async ({ page }) => {
    const pick = async (name: string) => {
      const box = page.getByRole('combobox', { name: 'Exercise' });
      await box.click();
      await box.fill(name);
      await page.getByRole('option', { name, exact: true }).click();
    };
    await page.getByRole('button', { name: 'Swap exercise' }).click();
    await pick('Barbell Full Squat');
    await page.getByRole('button', { name: 'Swap', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Barbell Full Squat' })).toBeVisible();
    await expect(page.locator('ol[aria-label=Exercises]')).not.toContainText('Underhand Lat Pulldown');
    await page.getByRole('button', { name: 'Add exercise' }).click();
    await pick('Box Squat');
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Box Squat' })).toBeVisible();
    await expect(page.locator('ol[aria-label=Exercises] > li')).toHaveCount(3);
  });

  test('T3 logging a set stays on the exercise and advances to its next set', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByRole('status')).toContainText('Saved set 1: 62.5 × 8');
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    await expect(page.getByText('Set 2 · target 50 × 10')).toBeVisible();
    await expect(chip(page, 1)).toContainText('1/3');
    // Finishing every set still keeps you here, offers "Next", and allows an extra set.
    await page.getByRole('button', { name: 'Log set 2' }).click();
    await page.getByRole('button', { name: 'Log set 3' }).click();
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(chip(page, 1)).toContainText('✓');
    await expect(page.getByRole('button', { name: /Next: Cable Curl/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log set 4' })).toBeVisible();
  });

  test("T13 finishing the last exercise shows a quiet 'Session complete', no emoji", async ({ page }) => {
    await page.getByRole('button', { name: 'Mark exercise done' }).click();
    await openEx(page, 2);
    await page.getByRole('button', { name: 'Mark exercise done' }).click();
    await expect(page.getByText('Session complete')).toBeVisible();
    expect(await page.locator('main').innerText()).not.toMatch(/\p{Extended_Pictographic}(?<![✓✎⚙])/u);
  });

  test('T11 can switch between exercises freely, in any order', async ({ page }) => {
    await openEx(page, 2);
    await expect(heading(page)).toContainText('Cable Curl');
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await openEx(page, 1);
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(chip(page, 1)).toContainText('0/3');
    await expect(chip(page, 2)).toContainText('1/2');
    await openEx(page, 2);
    await expect(setRow(page, 1)).toContainText('20 × 10');
  });

  test('T9 edit, then delete, a logged set', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await expect(page.getByText('Editing set 1')).toBeVisible();
    await page.getByLabel('Reps', { exact: true }).fill('12');
    await page.getByRole('button', { name: 'Update set 1' }).click();
    await expect(setRow(page, 1)).toContainText('62.5 × 12');
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByRole('button', { name: 'Delete set' }).click();
    await expect(page.getByRole('status')).toContainText('Deleted set 1');
    await expect(chip(page, 1)).toContainText('0/3');
    await expect(page.getByRole('button', { name: 'Log set 1' })).toBeVisible();
  });

  test('T6 rejects a bad entry instead of saving it', async ({ page }) => {
    await page.getByLabel('Reps', { exact: true }).fill('');
    await expect(page.getByRole('button', { name: 'Log set 1' })).toBeDisabled();
    await page.getByLabel('Weight (kg)', { exact: true }).fill('heavy');
    await expect(page.getByText('Weight like 62.5')).toBeVisible();
  });

  test('T12 mark an exercise done by hand, and reopen it', async ({ page }) => {
    await page.getByRole('button', { name: 'Mark exercise done' }).click();
    await expect(chip(page, 1)).toContainText('✓');
    await expect(page.getByRole('button', { name: /Next: Cable Curl/ })).toBeVisible();
    await page.getByRole('button', { name: 'Reopen' }).click();
    await expect(chip(page, 1)).toContainText('0/3');
  });

  test('T5 steppers adjust weight and reps', async ({ page }) => {
    await page.getByRole('button', { name: 'Weight (kg) plus' }).click();
    await page.getByRole('button', { name: 'Reps minus' }).click();
    await expect(page.getByLabel('Weight (kg)', { exact: true })).toHaveValue('65');
    await expect(page.getByLabel('Reps', { exact: true })).toHaveValue('7');
  });

  test('T14 data, tab and selected exercise survive a reload', async ({ page }) => {
    await openEx(page, 2);
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.reload();
    await expect(heading(page)).toContainText('Cable Curl');
    await expect(setRow(page, 1)).toContainText('20 × 10');
    await more(page, /^Exercises/);
    await page.reload();
    await expect(page.getByRole('link', { name: 'More', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByLabel('Search exercises')).toBeVisible(); // the tab survives a reload
  });

  test('T20 quick add logs a set on a past day, and Results shows it', async ({ page }) => {
    await more(page, /Quick add/);
    await expect(page.locator('header')).toContainText('Quick add');
    await page.getByLabel('Day').fill('2026-12-08');
    await pickExercise(page, 'Exercise', 'Cable Curl');
    await page.getByLabel('Weight (kg)', { exact: true }).fill('21');
    await page.getByLabel('Reps', { exact: true }).fill('9');
    await page.getByRole('button', { name: 'Save set' }).click();
    await expect(page.getByRole('status')).toContainText('Saved Cable Curl: 21 × 9 on 2026-12-08');
    await page.goto('/#/history/2026-12-08');
    await expect(page.getByRole('main')).toContainText('21×9');
  });

  test('T20 quick add: Back and Cancel go to More, and every button is 48 px tall', async ({ page }) => {
    await more(page, /Quick add/);
    for (const name of ['Weight (kg) minus', 'Weight (kg) plus', 'Reps minus', 'Reps plus', 'Cancel', 'Save set']) {
      const box = (await page.getByRole(name === 'Cancel' ? 'link' : 'button', { name, exact: true }).boundingBox())!;
      expect(box.height, name).toBeGreaterThanOrEqual(48);
    }
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(/#\/more$/);
    await page.getByRole('link', { name: /Quick add/ }).click();
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/#\/more$/);
  });

  test('T29 Log a workout: Back and Cancel go to Train, a copy fills the rows, every button is 48 px tall', async ({
    page,
  }) => {
    await page.goto('/#/oneoff');
    await expect(page.locator('header')).toContainText('Log a workout');
    await page.getByLabel('Copy a session').selectOption({ index: 1 });
    await expect(page.getByRole('group', { name: 'Exercise 1' })).toBeVisible();
    for (const name of [
      'Exercise 1: fewer sets',
      'Exercise 1: more sets',
      'Move exercise 1 down',
      'Remove exercise 1',
      'Start logging',
    ]) {
      const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
      expect(box.height, name).toBeGreaterThanOrEqual(48);
    }
    expect((await page.getByRole('link', { name: 'Cancel' }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
    // The copied exercises would be lost, so it asks first (#938).
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: 'Discard changes' }).click();
    await expect(page).toHaveURL(/#\/today$/);
  });

  test("T30 Add activity: saved under the day's Cardio in the coach's format; a bad entry is refused", async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Add activity' }).click();
    await expect(page).toHaveURL(/#\/activity$/);
    await expect(page.locator('header')).toContainText('Add activity');
    expect(
      (await page.getByRole('button', { name: 'Save', exact: true }).boundingBox())!.height,
    ).toBeGreaterThanOrEqual(48);
    expect((await page.getByRole('link', { name: 'Cancel' }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
    expect((await page.getByRole('link', { name: 'Back', exact: true }).boundingBox())!.height).toBeGreaterThanOrEqual(
      48,
    );
    for (const name of ['Activity', 'Minutes', 'Calories (optional)']) {
      // The field's box (the input sits inside its border), not the bare input element.
      expect(
        (await page.getByRole('textbox', { name }).locator('..').boundingBox())!.height,
        name,
      ).toBeGreaterThanOrEqual(48);
    }
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Give the activity a name')).toBeVisible();
    await expect(page).toHaveURL(/#\/activity$/);
    await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
    await page.getByRole('textbox', { name: 'Minutes' }).fill('45');
    await page.getByRole('textbox', { name: 'Calories (optional)' }).fill('520');
    await page.getByRole('textbox', { name: 'Notes (optional)' }).fill('hard class');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/today$/);
    // Today's file (the clock is not frozen here): the one log with a Cardio section.
    const cardio = await page.evaluate(() => {
      const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
      const file = Object.values(files).find(text => text.includes('## Cardio')) ?? '';
      return file.split('## Cardio')[1]?.split(/^## /m)[0]?.trim() ?? '';
    });
    expect(cardio).toBe('- Spin 45min — 520 kcal, hard class');
    await expect(page.getByText('Spin added').first()).toBeVisible();
  });

  test('T31 Add activity: a name used before is one button that fills the form from the last time', async ({
    page,
  }) => {
    await page.goto('/#/activity');
    await expect(page.getByText('Used before')).toHaveCount(0);
    await page.getByRole('textbox', { name: 'Activity' }).fill('Hockey');
    await page.getByRole('textbox', { name: 'Minutes' }).fill('60');
    await page.getByRole('textbox', { name: 'Calories (optional)' }).fill('700');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/today$/);
    await page.goto('/#/activity');
    const usedChip = page.getByRole('button', { name: 'Hockey, 60 minutes last time' });
    await expect(usedChip).toBeVisible();
    expect((await usedChip.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await usedChip.click();
    await expect(page.getByRole('textbox', { name: 'Activity' })).toHaveValue('Hockey');
    await expect(page.getByRole('textbox', { name: 'Minutes' })).toHaveValue('60');
    await expect(page.getByRole('textbox', { name: 'Calories (optional)' })).toHaveValue('700');
  });

  test('T32 Results: a day with only activities opens as its list of activities', async ({ page }) => {
    await page.goto('/#/activity');
    await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
    await page.getByRole('textbox', { name: 'Minutes' }).fill('45');
    await page.getByRole('textbox', { name: 'Calories (optional)' }).fill('520');
    await page.getByRole('textbox', { name: 'Notes (optional)' }).fill('hard class');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/today$/);
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    await page.goto(`/#/history/${today}`);
    const region = page.getByRole('region', { name: 'Activities' });
    await expect(region).toBeVisible();
    await expect(region.getByRole('listitem')).toHaveText(/Spin\s*45 min · 520 kcal\s*hard class/);
    await expect(page.getByText('No workout logged')).toHaveCount(0);
  });

  test('T33 Results: deleting an activity removes it, and Undo brings it back', async ({ page }) => {
    // Two days before the sample plan, so nothing was missed and the plan is not moved onto today (#577).
    await page.clock.setFixedTime(new Date('2026-12-09T10:00:00'));
    await page.reload();
    await page.goto('/#/activity');
    await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
    await page.getByRole('textbox', { name: 'Minutes' }).fill('45');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/today$/);
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    await page.goto(`/#/history/${today}`);
    const del = page.getByRole('button', { name: 'Delete Spin' });
    expect((await del.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    await del.click();
    await expect(page.getByRole('heading', { name: 'No workout logged' })).toBeVisible();
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByRole('region', { name: 'Activities' })).toContainText('Spin');
  });

  test("T20 a double tap on Quick add's Save logs one set", async ({ page }) => {
    await more(page, /Quick add/);
    await expect(page.locator('header')).toContainText('Quick add');
    await page.getByLabel('Day').fill('2026-12-08');
    await pickExercise(page, 'Exercise', 'Cable Curl');
    await page.getByLabel('Weight (kg)', { exact: true }).fill('20,5'); // a decimal comma is read as a point
    await page.getByLabel('Reps', { exact: true }).fill('9');
    const save = page.getByRole('button', { name: 'Save set' });
    await save.scrollIntoViewIfNeeded();
    const box = (await save.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(150);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByRole('status')).toContainText('20.5 × 9');
    await page.waitForTimeout(600);
    await page.goto('/#/history/2026-12-08');
    await expect(page.getByRole('main')).toContainText('20.5×9');
    expect((await page.getByRole('main').innerText()).match(/20\.5×9/g)).toHaveLength(1);
  });

  test('T20 a very high weight or rep count is asked about once, then saved as typed (#755)', async ({ page }) => {
    await more(page, /Quick add/);
    await page.getByLabel('Day').fill('2026-12-08');
    await pickExercise(page, 'Exercise', 'Cable Curl');
    await page.getByLabel('Weight (kg)', { exact: true }).fill('99999');
    await page.getByLabel('Reps', { exact: true }).fill('5');
    await page.getByRole('button', { name: 'Save set' }).click();
    const dialog = page.getByRole('dialog', { name: 'Are you sure?' });
    await expect(dialog).toContainText('99999 × 5');
    await dialog.getByRole('button', { name: 'Go back' }).click();
    await expect(page.getByLabel('Weight (kg)', { exact: true })).toHaveValue('99999');
    await page.getByRole('button', { name: 'Save set' }).click();
    await page.getByRole('dialog', { name: 'Are you sure?' }).getByRole('button', { name: 'Save as typed' }).click();
    await expect(page.getByRole('status')).toContainText('99999 × 5');
  });

  test('T16 set-entry controls are thumb-sized, in order and on screen (360 px wide)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(async () => {
      const box = async (name: string | RegExp) => (await page.getByRole('button', { name }).first().boundingBox())!;
      const wMinus = await box('Weight (kg) minus');
      const wPlus = await box('Weight (kg) plus');
      const rMinus = await box('Reps minus');
      const rPlus = await box('Reps plus');
      const log = await box('Log set 1');
      for (const b of [wMinus, wPlus, rMinus, rPlus]) {
        expect(b.width).toBeGreaterThanOrEqual(48);
        expect(b.height).toBeGreaterThanOrEqual(48);
      }
      expect(log.height).toBeGreaterThanOrEqual(48);
      // − and + sit at opposite ends of the input, with the value between them
      const input = (await page.getByLabel('Weight (kg)', { exact: true }).boundingBox())!;
      expect(input.x).toBeGreaterThanOrEqual(wMinus.x + wMinus.width);
      expect(wPlus.x).toBeGreaterThanOrEqual(input.x + input.width);
      // weight and reps are separate rows; Save sits below the steppers, not over them
      expect(rMinus.y).toBeGreaterThanOrEqual(wMinus.y + wMinus.height);
      expect(log.y).toBeGreaterThanOrEqual(rMinus.y + rMinus.height);
      // nothing spills off the screen
      for (const b of [wMinus, wPlus, rMinus, rPlus, log]) expect(b.x + b.width).toBeLessThanOrEqual(360);
    }).toPass(); // layout may still be settling right after the resize
  });

  test('T37 a note on an exercise and on a set shows on Train and survives a reload (#964)', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.getByRole('button', { name: 'Add note to Underhand Lat Pulldown' }).click();
    await page.getByRole('textbox', { name: 'Note' }).fill('seat on 4');
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByText('seat on 4', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Edit set 1/ }).click();
    await page.getByRole('button', { name: 'Add note to set 1' }).click();
    await page.getByRole('textbox', { name: 'Note' }).fill('L10 R9');
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(setRow(page, 1)).toContainText('L10 R9');
    await page.reload();
    await expect(setRow(page, 1)).toContainText('L10 R9');
    await expect(page.getByText('seat on 4', { exact: true })).toBeVisible();
  });

  test('T3 a logged set replaces its target, is clearly marked, and the next set is highlighted', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(setRow(page, 1)).toHaveAttribute('aria-current', 'step');
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(setRow(page, 2)).toHaveAttribute('aria-current', 'step');
    await expect(setRow(page, 1)).not.toHaveAttribute('aria-current', 'step');
    const logged = page.getByRole('button', { name: 'Edit set 1' });
    await expect(logged).toContainText('✓');
    await expect(logged).toContainText('62.5 × 8');
    await expect(setRow(page, 1)).toContainText('target 62.5 × 8+'); // the target stays as a muted second line
    await expect(logged).not.toContainText('8+'); // the big value is what was done
    expect((await logged.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    // One tap target to edit, and the table never overflows a 360 px screen.
    const table = (await page.locator('table').boundingBox())!;
    expect(table.x + table.width).toBeLessThanOrEqual(360);
  });

  test('T21 after Log set the rest timer counts up next to the next set, and Undo takes the set back', async ({
    page,
  }) => {
    await expect(page.getByText(/^Rest \d:\d\d$/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByText(/^Rest 0:0\d$/)).toBeVisible();
    await expect(page.getByText('Set 2 · target 50 × 10')).toBeVisible();
    const toast = (await page
      .getByRole('button', { name: 'Undo' })
      .locator('xpath=ancestor::*[@role="status"][1]')
      .boundingBox())!;
    const title = (await page.locator('.tl-TitleBar').first().boundingBox())!;
    expect(toast.y).toBeGreaterThanOrEqual(title.y + title.height); // the toast is under the title bar (#591)
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(chip(page, 1)).toContainText('0/3');
    await expect(page.getByRole('button', { name: 'Log set 1' })).toBeVisible();
    await expect(page.getByText(/^Rest \d:\d\d$/)).toHaveCount(0);
    expect(await actual(page)).not.toContain('Underhand Lat Pulldown');
  });

  test('T21b after Log set the next Log set button is fully above the bottom bar (#789)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 372 }); // short: the next entry starts below the fold
    await page.getByRole('button', { name: 'Log set 1' }).click();
    const log = page.getByRole('button', { name: 'Log set 2' });
    await expect(log).toBeVisible();
    const bar = page.getByRole('navigation', { name: 'Main' });
    await expect(async () => {
      const b = (await log.boundingBox())!;
      const nav = await bar.boundingBox();
      if (nav && nav.x === 0 && nav.width > nav.height) expect(b.y + b.height).toBeLessThanOrEqual(nav.y);
      expect(b.y).toBeGreaterThanOrEqual(0);
    }).toPass();
  });

  test('T22 every button on Train is 48 px tall', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.getByRole('button', { name: 'Edit set 1' }).waitFor();
    for (const button of await page.getByRole('main').getByRole('button').all()) {
      if (!(await button.isVisible())) continue;
      expect((await button.boundingBox())!.height, await button.innerText()).toBeGreaterThanOrEqual(48);
    }
  });

  test("T4 a logged set is written to the day's log file under ## Actual", async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    const logged = await actual(page);
    expect(logged).toMatch(/Underhand Lat Pulldown: 62\.5 ?x ?8\b/);
    expect(logged).not.toContain('Cable Curl'); // nothing logged there yet
  });

  test('T6 bodyweight loads are accepted', async ({ page }) => {
    for (const load of ['BW', 'BW+10', 'bw - 5']) {
      await page.getByLabel('Weight (kg)', { exact: true }).fill(load);
      await expect(page.getByText('Weight like 62.5')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Log set 1' })).toBeEnabled();
    }
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(setRow(page, 1)).toContainText('BW-5 × 8'); // written in the log's own form
  });

  test('T7 a quick double tap on Log set logs one set, not two', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).dblclick();
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    await expect(page.getByText('Set 2 · target 50 × 10')).toBeVisible();
    await expect(chip(page, 1)).toContainText('1/3');
    await expect(page.getByRole('button', { name: 'Edit set 2' })).toHaveCount(0);
  });

  test('T8 an extra set after the plan, prefilled from the set before', async ({ page }) => {
    for (const n of [1, 2, 3]) await page.getByRole('button', { name: `Log set ${n}` }).click();
    await expect(page.getByText('Set 4 · extra set')).toBeVisible();
    await expect(page.getByLabel('Weight (kg)', { exact: true })).toHaveValue('50');
    await expect(page.getByLabel('Reps', { exact: true })).toHaveValue('10');
    await page.getByLabel('Reps', { exact: true }).fill('7');
    await page.getByRole('button', { name: 'Log set 4' }).click();
    await expect(setRow(page, 4)).toContainText('50 × 7');
    await expect(page.getByRole('button', { name: 'Log set 5' })).toBeVisible();
  });

  test('T9 cancel an edit leaves the set as it was', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByLabel('Reps', { exact: true }).fill('3');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('Editing set 1')).toHaveCount(0);
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
    await expect(page.getByText('Set 2 · target 50 × 10')).toBeVisible();
  });

  test('Back cancels an edit and stays on Train (#984)', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    const url = page.url();
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await expect(page.getByText('Editing set 1')).toBeVisible();
    await page.goBack();
    await expect(page.getByText('Editing set 1')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Log set 2' })).toBeVisible();
    expect(page.url()).toBe(url);
    await expect(setRow(page, 1)).toContainText('62.5 × 8');
  });

  test("T10 a failed save says 'Not saved', keeps what you typed and writes nothing", async ({ page }) => {
    await page.getByLabel('Reps', { exact: true }).fill('0'); // the form takes it, the store refuses it (a set has at least one rep)
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByRole('alert')).toContainText('Not saved');
    await expect(page.getByLabel('Reps', { exact: true })).toHaveValue('0');
    await expect(page.getByRole('button', { name: 'Log set 1' })).toBeEnabled();
    expect(await actual(page)).not.toContain('Underhand Lat Pulldown');
  });

  test('T10 a failed edit stays an edit, so a retry updates the set instead of logging a new one', async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByLabel('Reps', { exact: true }).fill('0');
    await page.getByRole('button', { name: 'Update set 1' }).click();
    await expect(page.getByRole('alert')).toContainText('Not saved');
    await expect(page.getByText('Editing set 1')).toBeVisible();
    await expect(page.getByLabel('Reps', { exact: true })).toHaveValue('0');
    await page.getByLabel('Reps', { exact: true }).fill('6');
    await page.getByRole('button', { name: 'Update set 1' }).click();
    await expect(setRow(page, 1)).toContainText('62.5 × 6');
    expect(await actual(page)).toMatch(/Underhand Lat Pulldown: 62\.5 ?x ?6\s*$/m);
  });

  test('T7 a second tap just after the save logs nothing more', async ({ page }) => {
    const log = page.getByRole('button', { name: 'Log set 1' });
    await log.evaluate(el => el.scrollIntoView({ block: 'center' })); // clear of the fixed bottom bar
    const box = (await log.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.click(x, y);
    await page.waitForTimeout(150); // the second tap lands where "Log set 2" appears
    await page.mouse.click(x, y);
    await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
    await page.waitForTimeout(600);
    expect((await actual(page)).match(/62\.5 ?x ?8/g)).toHaveLength(1);
  });

  test('T4 in lb, a set keeps its exact kg weight, and saving it unchanged leaves the file as it was', async ({
    page,
  }) => {
    await page.evaluate(() => localStorage.setItem('tallylift.settings', JSON.stringify({ units: 'imperial' })));
    await page.reload();
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(setRow(page, 1)).toContainText('× 8');
    const before = await actual(page);
    expect(before).toMatch(/Underhand Lat Pulldown: 62\.5 ?x ?8\b/);
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByRole('button', { name: 'Update set 1' }).click();
    await expect(page.getByText('Editing set 1')).toHaveCount(0);
    expect(await actual(page)).toBe(before);
  });

  test("T13 logging every set of every exercise ends on 'Session complete'", async ({ page }) => {
    for (const n of [1, 2, 3]) await page.getByRole('button', { name: `Log set ${n}` }).click();
    await page.getByRole('button', { name: /Next: Cable Curl/ }).click();
    await expect(heading(page)).toContainText('Cable Curl');
    for (const n of [1, 2]) await page.getByRole('button', { name: `Log set ${n}` }).click();
    await expect(page.getByText('Session complete')).toBeVisible();
    await expect(page.getByText('2/2 done')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Next:/ })).toHaveCount(0);
  });

  test("T15 the 'Saved' message goes away on its own", async ({ page }) => {
    await page.getByRole('button', { name: 'Log set 1' }).click();
    const toast = page.getByRole('status').filter({ hasText: 'Saved set 1' });
    await expect(toast).toBeVisible();
    await expect(toast).toHaveCount(0, { timeout: 12000 });
  });

  test('T16 left-handed mirrors Reopen and Next', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 800 }); // from 420 px the action row sits side by side; under it, it stacks
    const order = async () => {
      await page.getByRole('button', { name: 'Mark exercise done' }).click();
      const reopen = (await page.getByRole('button', { name: 'Reopen' }).boundingBox())!;
      const next = (await page.getByRole('button', { name: /Next: Cable Curl/ }).boundingBox())!;
      await page.getByRole('button', { name: 'Reopen' }).click();
      return reopen.x < next.x ? 'reopen first' : 'next first';
    };
    expect(await order()).toBe('reopen first');
    await page.evaluate(() => localStorage.setItem('tallylift.settings', JSON.stringify({ leftHanded: true })));
    await page.reload();
    expect(await order()).toBe('next first');
  });

  test('T17 an earlier day opened from Results is a past workout whose sets can be logged, with a way back to Results', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/#/history/2026-12-08');
    const past = page.getByRole('region', { name: 'Past workout' });
    await expect(past).toContainText("Dec. 8 '26");
    await expect(page.getByRole('link', { name: "Back to today's workout" })).toHaveCount(0);
    await past.locator('ol[aria-label=Exercises] button').first().click(); // fully logged: none starts open
    await expect(past.getByRole('button', { name: /^Log set/ })).toBeVisible();
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/#\/history$/);
  });

  test('T17b a day with no workout says so and links back to Results', async ({ page }) => {
    await page.goto('/#/history/2020-01-01');
    await expect(page.getByRole('heading', { name: 'No workout logged' })).toBeVisible();
    await page.getByRole('link', { name: 'Back to Results' }).click();
    await expect(page).toHaveURL(/#\/history$/);
  });

  test('T23 the title bar names the session and has a calendar; the … menu holds Different session, Log a workout, Add activity, Overview and AI coach', async ({
    page,
  }) => {
    await expect(page.locator('header h1')).toHaveText('Pull A');
    await expect(page.getByRole('link', { name: 'Calendar' })).toBeVisible();
    await page.getByRole('button', { name: 'More actions' }).click();
    await expect(page.getByRole('menuitem')).toHaveText([
      'Do a different session',
      'Log a workout',
      'Add activity',
      'Overview',
      'AI coach',
    ]);
    await expect(page.getByRole('menuitem', { name: 'Do a different session' })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await page.getByRole('menuitem', { name: 'Do a different session' }).click();
    await sheet(page, 'Do a different session')
      .getByRole('button', { name: /Push A/ })
      .click();
    await expect(page.locator('header h1')).toHaveText('Push A');
  });

  test('T30 the calendar plans a later day in one tap and leaves Train as it was (#575, #875)', async ({ page }) => {
    const later = await planFromCalendar(page, 'Push A');
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Push A planned for/ })).toBeVisible();
    expect(await dayFile(page, later)).toContain('status: planned');
    await page.goto('/#/today');
    await expect(page.locator('header h1')).toHaveText('Pull A');
  });

  test('T30f with no workout open, planning from the calendar works, and today planned shows on Train (#875)', async ({
    page,
  }) => {
    // Remove the sample's plan: Train then only proposes the next session.
    await page.getByRole('link', { name: 'Calendar' }).click();
    await page.getByRole('button', { name: 'Remove plan' }).click();
    await page.goto('/#/today');
    await expect(page.getByRole('button', { name: /^Start / })).toBeVisible();
    await page.getByRole('link', { name: 'Calendar' }).click();
    await page.getByRole('button', { name: 'Plan Push A' }).click();
    await expect(page.getByRole('button', { name: '11 Push A planned, Fri' })).toBeVisible();
    await page.goto('/#/today');
    await expect(page.locator('header h1')).toHaveText('Push A');
  });

  test('T30g Plan several weeks lays the rotation over the chosen days, and one Undo takes them all back (#877)', async ({
    page,
  }) => {
    const days = () =>
      page.evaluate(() =>
        Object.keys(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>)
          .filter(k => /\/log\/[\d-]+\.md$/.test(k))
          .sort(),
      );
    await page.getByRole('link', { name: 'Calendar' }).click();
    await page.getByRole('button', { name: AHEAD.name }).click();
    await page.getByRole('button', { name: 'Plan several weeks' }).click();
    const weeks = sheet(page, 'Plan several weeks');
    await weeks.getByLabel('For how long').selectOption('2');
    // The word, not the box: each word has to tick its own day.
    await weeks.getByText('Wed', { exact: true }).click();
    await expect(weeks.getByRole('checkbox', { name: 'Wed', exact: true })).not.toBeChecked();
    await expect(weeks.getByRole('checkbox', { name: 'Mon', exact: true })).toBeChecked();
    await weeks.getByRole('button', { name: 'Plan 4 sessions' }).click();
    await expect(weeks).toBeHidden();
    await expect(page.locator('.fui-ToastTitle', { hasText: '4 sessions planned' })).toBeVisible();
    await expect.poll(() => dayFile(page, '2026-12-18')).toContain('status: planned');
    const planned = await days();
    await page.locator('.fui-Toast', { hasText: '4 sessions planned' }).getByText('Undo').click();
    await expect(page.locator('.fui-ToastTitle', { hasText: '4 removed' })).toBeVisible();
    expect(await days()).toHaveLength(planned.length - 4);
    expect(await dayFile(page, '2026-12-18')).toBe('');
  });

  test('T35 an activity on a day with a planned session moves that session along, and today stays as it was (#572)', async ({
    page,
  }) => {
    await planFromCalendar(page, 'Push A');
    // Add activity from the day opens with that day filled in (#875).
    await page.getByRole('link', { name: 'Add activity' }).click();
    await expect(page.getByLabel('Day', { exact: true })).toHaveValue(AHEAD.date);
    await expect(page.getByText(/Push A is planned for .* moves it and every later plan/)).toBeVisible();
    await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
    await page.getByRole('textbox', { name: 'Minutes' }).fill('45');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page).toHaveURL(/#\/today\/calendar\/2026-12-16$/);
    await expect(page.getByText('Spin added. Push A moved along.').first()).toBeVisible();
    // No second copy of the calendar in history: one Back leaves it (#926).
    await page.goBack();
    await expect(page).toHaveURL(/#\/today$/);
    await page.goForward();
    const files = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>);
    const byDay = async (d: string) => Object.entries(await files()).find(([k]) => k.endsWith(`/log/${d}.md`))?.[1];
    const activityDay = (await byDay(AHEAD.date))!;
    expect(activityDay).toContain('- Spin 45min');
    expect(activityDay).not.toContain('## Plan');
    expect(await byDay('2026-12-17')).toContain('session: Push A');
  });

  test('T30h Back from anything opened on a day returns to that day, and Plan and Remove keep focus there (#926, #927)', async ({
    page,
  }) => {
    await page.getByRole('link', { name: 'Calendar' }).click();
    await page.getByRole('button', { name: AHEAD.name }).click();
    const day = page.getByRole('region', { name: /Dec\. 16/ });
    await day.getByRole('button', { name: /^Plan Push A/ }).focus();
    await page.keyboard.press('Enter');
    await expect(day.getByRole('button', { name: 'Change day' })).toBeVisible();
    await expect(day.locator(':focus')).toHaveCount(1);
    // System Back, the title bar's Back, and Cancel twice.
    for (const leave of [
      () => page.goBack(),
      () => page.getByRole('link', { name: 'Back' }).click(),
      () => page.getByRole('link', { name: 'Cancel' }).click(),
      () => page.getByRole('link', { name: 'Cancel' }).click(),
    ]) {
      await day.getByRole('link', { name: 'Add activity' }).click();
      await expect(page.getByRole('textbox', { name: 'Activity' })).toBeVisible();
      await leave();
      await expect(day.getByRole('button', { name: 'Change day' })).toBeVisible();
    }
    await day.getByRole('button', { name: 'Remove plan' }).focus();
    await page.keyboard.press('Enter');
    await expect(day.getByRole('button', { name: /^Plan / }).first()).toBeFocused();
  });

  test('T30i at large text a day label wraps instead of being cut, so Pull and Push differ (#932)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole('link', { name: 'Calendar' }).click();
    const label = page.getByRole('button', { name: /^4 Pull A done/ }).getByText('Pull A');
    await label.evaluate(el => ((el as HTMLElement).style.cssText = 'font-size: 20px; line-height: 28px'));
    const cut = await label.evaluate(el => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight);
    expect(cut).toBe(false);
  });

  test('T30j a half-filled Add activity asks before it is thrown away (#938)', async ({ page }) => {
    await page.getByRole('link', { name: 'Calendar' }).click();
    await page.getByRole('link', { name: 'Add activity' }).click();
    await page.getByRole('textbox', { name: 'Activity' }).fill('Spin');
    await page.goBack();
    const ask = page.getByRole('dialog');
    await ask.getByRole('button', { name: 'Keep editing' }).click();
    await expect(page.getByRole('textbox', { name: 'Activity' })).toHaveValue('Spin');
    await page.getByRole('link', { name: 'Back' }).click();
    await ask.getByRole('button', { name: 'Discard changes' }).click();
    await expect(page).toHaveURL(/#\/today\/calendar/);
  });

  test('T30c a planned day: Change day moves it, and Undo moves it back (#576, #875)', async ({ page }) => {
    const later = await planFromCalendar(page, 'Push A');
    await page.getByRole('button', { name: 'Change day' }).click();
    const change = sheet(page, 'Change day');
    await change.getByRole('button', { name: 'Move it' }).click();
    await expect(change.getByText('Pick a day')).toBeVisible();
    const after = new Date(Date.parse(later) + 3 * 86_400_000).toISOString().slice(0, 10);
    await change.getByLabel('New day').fill(after);
    await change.getByRole('button', { name: 'Move it' }).click();
    await expect(change).toBeHidden();
    await expect.poll(() => dayFile(page, after)).toContain('session: Push A');
    expect(await dayFile(page, later)).toBe('');
    await page
      .locator('.fui-Toast', { hasText: /^Push A moved to/ })
      .getByText('Undo')
      .click();
    await expect.poll(() => dayFile(page, later)).toContain('session: Push A');
    expect(await dayFile(page, after)).toBe('');
  });

  test('T30e a planned day: Change session puts another session on it and Undo puts it back (#659, #875)', async ({
    page,
  }) => {
    const later = await planFromCalendar(page, 'Push A');
    await page.getByRole('button', { name: 'Change session' }).click();
    const change = sheet(page, 'Change session');
    await change.getByRole('button', { name: 'Change it' }).click();
    await expect(change.getByText('That session is already planned. Pick another')).toBeVisible();
    await change.getByRole('radio', { name: 'Pull A' }).check();
    await change.getByRole('button', { name: 'Change it' }).click();
    await expect(change).toBeHidden();
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Changed to Pull A on/ })).toBeVisible();
    expect(await dayFile(page, later)).toContain('session: Pull A');
    await page
      .locator('.fui-Toast', { hasText: /^Changed to Pull A on/ })
      .getByText('Undo')
      .click();
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Push A is back on/ })).toBeVisible();
    expect(await dayFile(page, later)).toContain('session: Push A');
  });

  test('T30d a planned day: Remove plan takes it off and Undo puts it back (#576, #875)', async ({ page }) => {
    const later = await planFromCalendar(page, 'Push A');
    await page.getByRole('button', { name: 'Remove plan' }).click();
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Push A removed from/ })).toBeVisible();
    expect(await dayFile(page, later)).toBe('');
    await page
      .locator('.fui-Toast', { hasText: /^Push A removed from/ })
      .getByText('Undo')
      .click();
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Push A is back on/ })).toBeVisible();
    expect(await dayFile(page, later)).toContain('session: Push A');
  });

  test('T34 a plan whose day passed moves to today when Train opens, with its content kept (#577)', async ({
    page,
  }) => {
    const days = () =>
      page.evaluate(() =>
        Object.keys(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>)
          .filter(k => /\/log\/[\d-]+\.md$/.test(k))
          .map(k => k.slice(-13, -3)),
      );
    // The sample plan is dated 2026-12-11, today in these specs. Not touched on its day, it is missed three days later.
    await page.clock.setFixedTime(new Date('2026-12-14T09:00:00'));
    await page.reload();
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect.poll(days).toContain('2026-12-14');
    expect(await days()).not.toContain('2026-12-11');
    // Opening Train again moves nothing more.
    await page.reload();
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    expect((await days()).filter(d => d > '2026-12-14')).toEqual([]);
  });

  test('T36 starting a session early moves its planned day to today (#878)', async ({ page }) => {
    const days = () =>
      page.evaluate(() =>
        Object.keys(JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>)
          .filter(k => /\/log\/[\d-]+\.md$/.test(k))
          .map(k => k.slice(-13, -3)),
      );
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    // Opening Train on 2026-12-14 moves the missed sample plan there (#577), which puts the demo's files in storage.
    await page.clock.setFixedTime(new Date('2026-12-14T09:00:00'));
    await page.reload();
    await expect.poll(days).toContain('2026-12-14');
    // Then: nothing on today, and Push A, the session then due, planned two days later.
    await page.evaluate(() => {
      const files = JSON.parse(localStorage.getItem('tallylift.demoFiles')!) as Record<string, string>;
      const plans = Object.keys(files).filter(
        k => /\/log\/[\d-]+\.md$/.test(k) && files[k]!.includes('status: planned'),
      );
      for (const k of plans) delete files[k];
      files[plans[0]!.replace(/[\d-]+\.md$/, '2026-12-16.md')] =
        '---\ndate: 2026-12-16\nsession: Push A\nstatus: planned\n---\n\n## Plan\n- Cable Curl: 15 x 8\n';
      localStorage.setItem('tallylift.demoFiles', JSON.stringify(files));
    });
    await page.reload();
    await page.getByRole('button', { name: 'Start Push A' }).click();
    await expect(page.locator('.fui-ToastTitle', { hasText: /^Push A moved from .* to today$/ })).toBeVisible();
    await expect(heading(page)).toContainText('Cable Curl');
    expect(await days()).toContain('2026-12-14');
    expect(await days()).not.toContain('2026-12-16');
  });

  test('an open sheet covers the fixed rail at 820 px: the rail is not drawn above it (#589)', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Do a different session' }).click();
    await expect(sheet(page, 'Do a different session')).toBeVisible();
    const rail = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
    const topIsRail = await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('nav[aria-label="Main"]'),
      [rail.x + rail.width / 2, rail.y + 20],
    );
    expect(topIsRail).toBe(false); // the sheet's overlay is on top, so the rail cannot be tapped through it
  });

  test('T24 the calendar shows the month; a logged past day opens in Results, and there is no day picker in Train', async ({
    page,
  }) => {
    await expect(page.getByLabel('Day', { exact: true })).toHaveCount(0);
    await page.getByRole('link', { name: 'Calendar' }).click();
    await expect(page).toHaveURL(/#\/today\/calendar$/);
    await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible();
    const day = page.getByRole('button', { name: '8 Pull A done, Tue' });
    for (const side of ['width', 'height'] as const)
      expect((await day.boundingBox())![side]).toBeGreaterThanOrEqual(48);
    await day.click();
    await page
      .getByRole('region', { name: /Dec\. 8/ })
      .getByRole('link')
      .click();
    await expect(page).toHaveURL(/#\/history\/2026-12-08$/);
    await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('T24b the system Back closes a sheet instead of leaving the page, also after the sheet was closed another way', async ({
    page,
  }) => {
    await page.goto('/#/exercises');
    const url = page.url();
    const open = page.getByRole('button', { name: /^Filter/ });
    const filter = filterSheet(page);
    await open.click();
    await expect(filter).toBeVisible();
    await page.goBack();
    await expect(filter).toBeHidden();
    expect(page.url()).toBe(url);
    await open.click();
    await expect(filter).toBeVisible();
    // Escape goes to the focused element: wait until the sheet has taken focus, or the key can land on the page behind it.
    await expect(filter.and(page.locator(':focus-within'))).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(filter).toBeHidden();
    await open.click();
    await expect(filter).toBeVisible();
    await page.goBack();
    await expect(filter).toBeHidden();
    expect(page.url()).toBe(url);
  });

  test('T24c Back right after closing and reopening a sheet still closes it', async ({ page }) => {
    await page.goto('/#/exercises');
    const url = page.url();
    const filter = filterSheet(page);
    await expect(page.getByRole('button', { name: /^Filter/ })).toBeVisible();
    // Reopen 0 to 3 ms after the history undo of the close was issued, while it is still on its way.
    for (const gap of [0, 1, 2, 3]) {
      await page.evaluate(async delay => {
        const button = () =>
          [...document.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Filter'))!;
        const go = history.go.bind(history);
        history.go = (steps?: number) => {
          history.go = go;
          go(steps);
          setTimeout(() => button().click(), delay);
        };
        button().click();
        await new Promise(resolve => setTimeout(resolve, 150));
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 300));
        history.go = go;
      }, gap);
      await expect(filter).toBeVisible();
      await page.goBack();
      await expect(filter).toBeHidden();
      expect(page.url()).toBe(url);
    }
    // A link followed from inside a sheet leaves the sheet's history layer behind. It must not count for the next one.
    await page.goto('/#/today');
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Do a different session' }).click();
    const picker = sheet(page, 'Do a different session');
    await expect(picker).toBeVisible();
    await picker.evaluate(dialog => {
      const link = Object.assign(document.createElement('a'), { href: '#/exercises', textContent: 'Go' });
      dialog.append(link);
      link.click();
    });
    await expect(picker).toBeHidden();
    await page.getByRole('button', { name: /^Filter/ }).click();
    await expect(filter).toBeVisible();
    await page.goBack();
    await expect(filter).toBeHidden();
    await expect(page).toHaveURL(/#\/exercises$/);
  });

  test('T25 Overview lists every exercise and the rules, and Back returns to Train', async ({ page }) => {
    await page.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Overview' }).click();
    await expect(page).toHaveURL(/#\/today\/overview$/);
    await expect(page.locator('header h1')).toHaveText('Overview');
    await expect(page.getByText('Underhand Lat Pulldown')).toBeVisible();
    await expect(page.getByText('Cable Curl')).toBeVisible();
    await expect(page.getByText('10 clean reps on a set moves it up')).toBeVisible();
    await page.getByRole('link', { name: 'Back to Train' }).click();
    await expect(page).toHaveURL(/#\/today$/);
  });

  test('T26 from 1024 px the exercises are on the left and the open one, with its entry and timer, on the right', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const list = page.locator('ol[aria-label=Exercises]');
    const open = page.locator("ol[aria-label='Open exercise']");
    await expect(list.getByRole('button')).toHaveCount(2);
    await expect(open.getByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeVisible();
    const listBox = await list.boundingBox();
    const openBox = await open.boundingBox();
    expect(listBox!.x + listBox!.width).toBeLessThanOrEqual(openBox!.x);
    await expect(chip(page, 1)).toHaveAttribute('aria-current', 'step');
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByText(/^Rest \d+:\d\d$/)).toBeVisible(); // the timer is in the open exercise, the list stays put
    await openEx(page, 2);
    await expect(open.getByRole('heading', { name: 'Cable Curl' })).toBeVisible();
    await expect(chip(page, 2)).toHaveAttribute('aria-current', 'step');
    await expect(list.getByRole('button')).toHaveCount(2);
  });

  test('T27 in phone landscape the title bar is compact and the entry sits beside the set table', async ({ page }) => {
    await page.setViewportSize({ width: 740, height: 360 });
    const table = await page.locator('table').boundingBox();
    const entry = await page.getByLabel('Weight (kg)', { exact: true }).boundingBox();
    expect(table!.x + table!.width).toBeLessThanOrEqual(entry!.x);
    expect(entry!.y).toBeLessThan(table!.y + table!.height); // side by side, not one above the other
    const bar = await page.locator('header').first().boundingBox();
    expect(bar!.height).toBeLessThanOrEqual(64);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.setViewportSize({ width: 360, height: 372 });
    const stacked = await page.getByRole('button', { name: 'Log set 1' }).boundingBox();
    const tableAbove = await page.locator('table').boundingBox();
    expect(stacked!.y).toBeGreaterThan(tableAbove!.y + tableAbove!.height - 1);
  });

  test.describe('Today is the one place for the active workout', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('T1 the bar is Train, Results and More; the old Sessions link lands on Train', async ({ page }) => {
      const nav = page.getByRole('navigation', { name: 'Main' });
      await expect(nav.getByRole('link')).toHaveText(['Train', 'Results', 'More']);
      await expect(nav.getByRole('link', { name: 'Sessions' })).toHaveCount(0);
      await page.goto('/#/exercises');
      await page.goto('/#/sessions');
      await expect(page).toHaveURL(/#\/today$/);
      await expect(heading(page)).toContainText('Underhand Lat Pulldown');
      await expect(page.getByText('Weights in kg')).toBeVisible(); // the rules and notes under the list are still there
    });

    test('T18 the day after a finished session, Today offers the next one in the rotation and writes it only on a tap', async ({
      page,
    }) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Start this split' }).click();
      await expect(page.locator('header')).toContainText('Full body');
      // pretend that session was finished yesterday
      await page.evaluate(() => {
        const files = JSON.parse(localStorage.getItem('tallylift.demoFiles')!) as Record<string, string>;
        const [path, text] = Object.entries(files).find(([k]) => /\/log\/\d{4}-\d{2}-\d{2}\.md$/.test(k))!;
        const d = new Date(Date.now() - 864e5);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const doneLines = text
          .split('\n')
          .filter(l => l.startsWith('- '))
          .map(l => l.replace(/ x (\d+)(-\d+)?/g, 'x$1'))
          .join('\n');
        delete files[path];
        files[`athletes/me/log/${iso}.md`] =
          text.replace(/date: .*/, `date: ${iso}`).replace('status: planned', 'status: done') +
          `\n## Actual\n${doneLines}\n`;
        localStorage.setItem('tallylift.demoFiles', JSON.stringify(files));
      });
      await page.reload();
      await expect(page.getByRole('heading', { name: 'Up next: Full body' })).toBeVisible();
      // nothing is written until the tap, so opening the app on a rest day leaves no planned day behind
      const logs = () =>
        page.evaluate(
          () =>
            Object.keys(JSON.parse(localStorage.getItem('tallylift.demoFiles')!) as Record<string, string>).filter(k =>
              k.includes('/log/'),
            ).length,
        );
      expect(await logs()).toBe(1);
      await page.getByRole('button', { name: 'Start Full body' }).click();
      await expect(page.locator('header')).toContainText('Full body');
      expect(await logs()).toBe(2);
      await expect(heading(page)).toContainText('Leg Press');
    });

    test("T28 doing a different session leaves the one that was due as Next up (bump, don't skip)", async ({
      page,
    }) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await page.getByRole('link', { name: 'View popular workout splits' }).click();
      await page.getByRole('button', { name: /^Upper \/ lower/ }).click();
      await page.getByRole('button', { name: 'Select Upper / lower' }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Start this split' }).click();
      await expect(page.locator('header')).toContainText('Upper A');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Do a different session' }).click();
      await sheet(page, 'Do a different session')
        .getByRole('button', { name: /Lower A/ })
        .click();
      await expect(page.locator('header')).toContainText('Lower A');
      await expect(page.getByRole('heading', { name: 'Next up: Upper A' })).toBeVisible();
      await page.getByRole('button', { name: /^Log set 1/ }).click();
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Next up: Upper A' })).toBeVisible();
    });

    test("T19 once sets are logged today, the session can't be swapped or replaced by a one-off", async ({ page }) => {
      await page.evaluate(() => localStorage.clear());
      await page.goto('/');
      await page.getByRole('button', { name: 'Get started' }).click();
      await page.getByRole('button', { name: 'Build my split' }).click();
      await page.getByRole('link', { name: 'View popular workout splits' }).click();
      await page.getByRole('button', { name: /^Upper \/ lower/ }).click();
      await page.getByRole('button', { name: 'Select Upper / lower' }).click();
      await page.getByRole('button', { name: 'Next' }).click();
      await page.getByRole('button', { name: 'Start this split' }).click();
      await expect(page.locator('header')).toContainText('Upper A');
      await page.getByRole('button', { name: /^Log set 1/ }).click();
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
      await page.getByRole('button', { name: 'More actions' }).click();
      await expect(page.getByRole('menuitem', { name: 'Do a different session' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      await page.getByRole('menuitem', { name: 'Log a workout' }).click();
      await expect(page.getByRole('alert')).toContainText('Today already has logged sets');
      await expect(page.getByRole('button', { name: 'Start logging' })).toBeDisabled();
      await page.goto('/#/today');
      await expect(page.locator('header')).toContainText('Upper A');
      await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
    });
  });
});

test.describe('Performance with two years of data', { tag: ['@train', '@perf'] }, () => {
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

  /** The browser demo keeps its files in localStorage; seed them the way the app saves them (useDataFolderStore.ts). */
  const seed = (page: Page) =>
    page.addInitScript(
      ({ demo, ack }) => {
        localStorage.setItem('tallylift.disclaimer', ack);
        localStorage.setItem('tallylift.dataDir', '(browser demo, in memory)');
        localStorage.setItem('tallylift.demoFiles', JSON.stringify(demo));
      },
      { demo: files, ack: JSON.stringify({ version: DISCLAIMER_VERSION, at: '2026-12-01T00:00:00.000Z' }) },
    );

  // The dev server compiles each module the first time a browser asks for it. Visit every screen once, unthrottled,
  // so the timed runs measure the app and not Vite.
  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await seed(page);
    for (const hash of ['', '#/history', `#/history/${oldest}`, '#/exercises', '#/more']) {
      await page.goto(`/${hash}`);
      await page.waitForLoadState('networkidle');
    }
    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${newest}T20:00:00Z`));
    await seed(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  });

  const report = (name: string, ms: number) =>
    test.info().annotations.push({ type: 'perf', description: `${name}: ${ms} ms` });
  const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });

  test('cold start to Train', async ({ page }) => {
    const ms = await time(
      () => page.goto('/'),
      () => expect(page.getByRole('list', { name: 'Exercises' })).toBeVisible(),
    );
    report('cold start to Train', ms);
    expect(ms).toBeLessThan(BUDGET_MS.coldStart);
  });

  test('Results with the whole history', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('list', { name: 'Exercises' })).toBeVisible();
    const ms = await time(
      () => nav(page).getByRole('link', { name: 'Results' }).click(),
      () => expect(page.getByRole('main').locator(`a[href="#/history/${newest}"]`).first()).toBeVisible(),
    );
    report('open Results', ms);
    expect(ms).toBeLessThan(BUDGET_MS.results);
  });

  test('a day from two years ago', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('list', { name: 'Exercises' })).toBeVisible();
    const ms = await time(
      () => page.evaluate(day => (location.hash = `#/history/${day}`), oldest),
      () => expect(page.getByRole('region', { name: 'Past workout' })).toBeVisible(),
    );
    report('open an old day', ms);
    expect(ms).toBeLessThan(BUDGET_MS.oldDay);
  });

  test('the exercise library', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('list', { name: 'Exercises' })).toBeVisible();
    const ms = await time(
      () => more(page, /^Exercises/),
      () => expect(page.getByRole('status').filter({ hasText: 'exercises' })).toContainText(/\d+ of \d+ exercises/),
    );
    report('open the exercise library', ms);
    expect(ms).toBeLessThan(BUDGET_MS.library);
  });
});
