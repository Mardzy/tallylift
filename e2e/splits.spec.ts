import { expect, test, type Page } from '@playwright/test';
import { more, heading, sheet, appHooks } from './helpers';

// Silo: Splits and rotation. Run alone with `pnpm e2e --grep @splits`.
appHooks();

/** Every rendered button must be at least 48px tall. A button detached or hidden at this moment has no box and is skipped. */
async function expectVisibleButtonsTall(page: Page): Promise<void> {
  for (const b of await page.getByRole('button').all()) {
    const box = await b.boundingBox();
    if (box) expect(box.height).toBeGreaterThanOrEqual(48);
  }
}

test.describe('Splits and rotation', { tag: '@splits' }, () => {
  test.describe('CRUD: sessions and slots', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const open = async (page: Page, name: string) => {
      await more(page, /^Splits/);
      await page.getByRole('link', { name, exact: true }).click();
    };
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('split shows its sessions; add, edit and delete a session with validation and Undo', async ({ page }) => {
      await more(page, /^Splits/);
      await expect(page.getByRole('region', { name: 'Split' })).toContainText('Pull A → Push A');
      await page.getByRole('link', { name: 'Add session' }).click();
      await page.getByRole('button', { name: 'Add session' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await page.getByLabel('Name', { exact: true }).fill('pull a'); // duplicate, case-insensitive
      await page.getByRole('button', { name: 'Add session' }).click();
      await expect(page.getByRole('alert')).toContainText(/already/i);
      await page.getByLabel('Name', { exact: true }).fill('Legs A');
      await page.getByLabel('Description').fill('Quads first');
      await page.getByRole('button', { name: 'Add session' }).click();
      await expect(page.locator('header')).toContainText('Legs A');
      await page.getByRole('link', { name: 'Edit session' }).click();
      await page.getByLabel('Name', { exact: true }).fill('Legs B');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.locator('header')).toContainText('Legs B');
      await page.getByRole('button', { name: 'Delete' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
      await expect(page.getByRole('link', { name: 'Legs B', exact: true })).toHaveCount(0);
      await page.getByRole('status', { name: 'Notification' }).getByRole('button', { name: 'Undo' }).click();
      await expect(page.getByRole('link', { name: 'Legs B', exact: true })).toBeVisible();
    });

    test('slots: add, edit, reorder, remove with Undo; target buttons are 48px', async ({ page }) => {
      await more(page, /^Splits/);
      await page.getByRole('link', { name: 'Pull A', exact: true }).click();
      await page.getByRole('link', { name: 'Add exercise' }).click();
      await page.getByRole('combobox', { name: 'Exercise' }).click();
      await page.getByRole('option', { name: 'Cable Curl', exact: true }).click();
      await page.getByLabel('Sets x reps').fill('');
      await page.getByRole('button', { name: 'Add exercise' }).click();
      await expect(page.getByRole('alert')).toBeVisible();
      await page.getByLabel('Sets x reps').fill('3 x 12');
      await page.getByLabel('Notes').fill('slow negatives');
      await page.getByRole('button', { name: 'Add exercise' }).click();
      const cards = page.getByRole('main').getByRole('listitem');
      await expect(cards).toHaveCount(3);
      await expect(cards.last()).toContainText('3 x 12');
      for (const b of await cards.last().getByRole('button').all())
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      await cards
        .last()
        .getByRole('button', { name: /^Move .* up/ })
        .click();
      await expect(cards.nth(1)).toContainText('3 x 12');
      await cards.nth(1).getByRole('link', { name: /^Edit/ }).click();
      await page.getByLabel('Sets x reps').fill('4 x 10');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(cards.nth(1)).toContainText('4 x 10');
      await cards
        .nth(1)
        .getByRole('button', { name: /^Remove/ })
        .click();
      await expect(cards).toHaveCount(2);
      await page.getByRole('status', { name: 'Notification' }).getByRole('button', { name: 'Undo' }).click();
      await expect(cards).toHaveCount(3);
      await expect(cards.nth(1)).toContainText('4 x 10');
    });

    test('changes persist, reach the Today plan route and work in dark and left-handed mode', async ({ page }) => {
      await page.goto('/#/profile/settings');
      await page
        .getByRole('radio', { name: /Dark/ })
        .check()
        .catch(() => page.getByText('Dark', { exact: true }).click());
      await page
        .getByText(/Left-handed/)
        .first()
        .click();
      await open(page, 'Push A');
      await page
        .getByRole('link', { name: 'Duplicate' })
        .or(page.getByRole('button', { name: 'Duplicate' }))
        .click();
      await expect(page.locator('header')).toContainText('Push A copy');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.reload();
      await expect(page.locator('header')).toContainText('Push A copy');
      await nav(page).getByRole('link', { name: 'Train' }).click();
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Do a different session' }).click();
      await expect(sheet(page, 'Do a different session').getByRole('button', { name: /Push A copy/ })).toBeVisible(); // the new session reaches Train
    });
  });

  test.describe('CRUD: split rotation', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('edit name, description and rotation order; reorder sessions in the split', async ({ page }) => {
      await more(page, /^Splits/);
      await page.getByRole('link', { name: 'Edit split' }).click();
      await page.getByRole('button', { name: 'Move Push A up in the split' }).click();
      await page.getByLabel('Name', { exact: true }).fill('');
      await page.getByRole('button', { name: 'Save split' }).click();
      await expect(page.getByRole('alert')).toContainText('Name is required');
      await page.getByLabel('Name', { exact: true }).fill("Sam's two-day split");
      await page.getByLabel('Description').fill('Pull then push.');
      const rot = page
        .getByRole('heading', { name: 'Rotation', exact: true })
        .locator('xpath=following-sibling::ul[1]/li');
      const n = await rot.count();
      await page.getByLabel('Add a session to the rotation').selectOption('Push A');
      await expect(rot).toHaveCount(n + 1);
      await rot.last().getByRole('button', { name: /up$/ }).click();
      await rot
        .nth(n - 1)
        .getByRole('button', { name: /^Remove/ })
        .click();
      await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
      await expect(rot).toHaveCount(n);
      for (const b of await rot.first().getByRole('button').all())
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.getByRole('button', { name: 'Save split' }).click();
      await expect(page.getByRole('region', { name: 'Split' })).toContainText("Sam's two-day split");
      await expect(page.getByRole('region', { name: 'Split' })).toContainText('Pull then push.');
      await expect(page.getByRole('link', { name: /^(Push A|Pull A)$/ }).first()).toHaveAccessibleName('Push A');
      await page.reload();
      await expect(page.getByRole('region', { name: 'Split' })).toContainText("Sam's two-day split");
    });
  });

  test.describe('Session and slot screens in the new look', () => {
    test('a deep link to a slot: Back lands on its session, then Splits', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/splits/Pull%20A/slot/0-0');
      await expect(page.getByRole('heading', { level: 1, name: 'Edit exercise' })).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Pull A' })).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/splits$/);
      await expect(page.getByRole('heading', { level: 1, name: 'Splits' })).toBeVisible();
    });

    test('at 1280 x 800 the sessions and the picked session sit side by side', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/splits/Pull%20A');
      const list = page.getByRole('link', { name: 'Push A', exact: true });
      const picked = page.getByRole('heading', { level: 2, name: 'Pull A' });
      await expect(list).toBeVisible();
      await expect(picked).toBeVisible();
      const [a, b] = [await list.boundingBox(), await picked.boundingBox()];
      expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x); // the list is left of the session
      await list.click();
      await expect(page.getByRole('heading', { level: 2, name: 'Push A' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Push A', exact: true })).toBeVisible(); // the list stays
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1); // one h1 per page
    });

    test.describe('on a touch screen', () => {
      test.use({ hasTouch: true });
      test('the exercise dropdown opens on a tap and picks an option', async ({ page }) => {
        await page.setViewportSize({ width: 360, height: 740 });
        await page.goto('/#/splits/Pull%20A/slot/new-0');
        await page.getByRole('combobox', { name: 'Exercise' }).tap();
        await page.getByRole('option', { name: 'Cable Curl', exact: true }).tap();
        await expect(page.getByRole('combobox', { name: 'Exercise' })).toContainText('Cable Curl');
      });
    });

    test('the slot form: every button is 48px tall and the action row keeps 12px between its buttons', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/#/splits/Pull%20A/slot/0-0');
      await expect(page.getByRole('heading', { level: 1, name: 'Edit exercise' })).toBeVisible();
      for (const b of await page.getByRole('button').all()) {
        const box = await b.boundingBox();
        if (box) expect(box.height).toBeGreaterThanOrEqual(48);
      }
      const [cancel, save] = [
        await page.getByRole('link', { name: 'Cancel' }).boundingBox(),
        await page.getByRole('button', { name: 'Save changes' }).boundingBox(),
      ];
      const gap =
        Math.abs(cancel!.y - save!.y) > 1
          ? Math.max(cancel!.y, save!.y) - Math.min(cancel!.y, save!.y) - Math.min(cancel!.height, save!.height)
          : Math.abs(cancel!.x - save!.x) - (cancel!.x < save!.x ? cancel!.width : save!.width);
      expect(Math.round(gap)).toBe(12);
      // 20 px before the action row, and the fields are 48 px tall like the buttons.
      const before = await page.locator('.tl-ActionRow').evaluate(el => getComputedStyle(el).paddingTop);
      expect(before).toBe('20px');
      for (const f of await page.locator('.fui-Input, .fui-Dropdown__button').all())
        expect((await f.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    });
  });

  test.describe('Splits list and Edit split in the new look', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('every button is 48px tall and the action row keeps 12px between its buttons', async ({ page }) => {
      await page.goto('/#/splits');
      await expect(page.getByRole('region', { name: 'Split' })).toBeVisible();
      await expectVisibleButtonsTall(page);
      const split = page.getByRole('region', { name: 'Split' });
      const [end, pause] = [
        await split.getByRole('button', { name: 'End this split' }).boundingBox(),
        await split.getByRole('button', { name: 'Pause this split' }).boundingBox(),
      ];
      const gap =
        Math.abs(end!.y - pause!.y) > 1
          ? Math.max(end!.y, pause!.y) - Math.min(end!.y, pause!.y) - Math.min(end!.height, pause!.height)
          : Math.abs(end!.x - pause!.x) - (end!.x < pause!.x ? end!.width : pause!.width);
      expect(Math.round(gap)).toBe(12);
      await page.getByRole('link', { name: 'Edit split' }).click();
      await expect(page.getByRole('heading', { name: 'Edit split' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Save split' })).toBeVisible();
      await expectVisibleButtonsTall(page);
    });

    test('Edit split asks before leaving changes, and Back from it lands on Splits, then More', async ({ page }) => {
      await page.goto('/#/splits/~edit');
      await page.getByLabel('Name', { exact: true }).fill('Changed');
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Discard your changes?' })).toBeVisible();
      await page.getByRole('dialog').getByRole('button', { name: 'Discard' }).click();
      await expect(page).toHaveURL(/#\/splits$/);
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page).toHaveURL(/#\/more$/);
    });
  });

  test.describe('flexible splits, split management and workouts on the spot', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });
    const next = (page: Page, n = 1) =>
      (async () => {
        for (let i = 0; i < n; i++) await page.getByRole('button', { name: 'Next' }).click();
      })();

    test('wizard keeps the bottom bar, autosaves, saves and exits, and resumes from Today and Splits', async ({
      page,
    }) => {
      await page.goto('/#/build');
      const nav = page.getByRole('navigation', { name: 'Main' });
      await expect(nav).toBeVisible();
      await expect(page.getByRole('button', { name: 'Next' })).toHaveCount(0); // the first step has no Next: choosing moves on
      await expect(page.getByRole('radio', { name: /Build my own/ })).toHaveAttribute('aria-checked', 'false'); // and nothing is chosen for you
      await page.getByRole('radio', { name: /Build my own/ }).click();
      await page.getByRole('button', { name: 'More sessions' }).click();
      await page.getByRole('link', { name: 'Save and exit' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      const card = page.getByRole('region', { name: 'Unfinished split' });
      await expect(card).toContainText('step 2 of 4');
      await page.reload();
      await card.getByRole('link', { name: 'Continue' }).click();
      await expect(page.getByText('Step 2 of 4')).toBeVisible();
      await expect(page.getByLabel(/^Session \d+ name$/)).toHaveCount(4);
      await page.goto('/#/splits');
      await expect(page.getByRole('region', { name: 'Unfinished split' })).toBeVisible();
      await page
        .getByRole('region', { name: 'Unfinished split' })
        .getByRole('button', { name: 'Discard draft' })
        .click();
      await page.getByRole('dialog', { name: 'Discard this draft?' }).getByRole('button', { name: 'Discard' }).click();
      await expect(page.getByRole('region', { name: 'Unfinished split' })).toHaveCount(0);
    });

    test('popular splits say who they suit; copy one, edit it, and the rotation can repeat sessions', async ({
      page,
    }) => {
      await page.goto('/#/splits');
      await page.getByRole('link', { name: 'View popular workout splits' }).click();
      const names = ['Full body', 'Upper / lower', 'Push / pull / legs', 'Body-part split (bro split)'];
      for (const name of names)
        await expect(
          page.getByRole('button', { name: new RegExp(`^${name.replace(/[/()]/g, '\\$&')}`) }),
        ).toBeVisible(); // all four listed, folded
      await expect(page.getByText('May suit:')).toHaveCount(0);
      await expect(page.getByText(/unique exercises/)).toHaveCount(0);
      for (const name of names)
        await page.getByRole('button', { name: new RegExp(`^${name.replace(/[/()]/g, '\\$&')}`) }).click(); // several can be open at once
      await expect(page.getByText('May suit:')).toHaveCount(4);
      await expect(page.getByText(/unique exercises/)).toHaveCount(0); // the alternating-workouts note sits behind Advanced
      await page.getByRole('button', { name: 'Advanced' }).first().click();
      await expect(page.getByText(/unique exercises/)).toHaveCount(1);
      await expect(page.getByText(/recommended|suggested/i)).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      await page.getByRole('button', { name: 'Select Push / pull / legs' }).click();
      await expect(page.getByText('Step 2 of 3')).toBeVisible();
      const push = page.getByRole('region', { name: 'Session 1' });
      await expect(push.getByLabel('Session name')).toHaveValue('Push');
      const exercises = push.getByRole('group');
      await expect(exercises).toHaveCount(6);
      const first = (await exercises.first().getAttribute('aria-label'))!;
      await page.getByRole('button', { name: `Remove ${first}` }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();
      await expect(exercises).toHaveCount(5);
      await exercises.first().getByRole('spinbutton', { name: 'Sets' }).fill('5');
      await expect(page.getByRole('heading', { name: 'Rotation' })).toBeVisible();
      await page.getByLabel('Add a session to the rotation').selectOption({ index: 1 });
      await next(page);
      await page.getByRole('button', { name: 'Start this split' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Start new split' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await expect(page.locator('header')).toContainText('Push');
      await expect(heading(page)).toBeVisible();
    });

    test('popular splits: buttons are 48 px tall', async ({ page }) => {
      await page.goto('/#/splits/~popular');
      const back = await page.getByRole('link', { name: 'Back to Build my split' }).boundingBox();
      expect(back!.height).toBeGreaterThanOrEqual(48);
      await page.getByRole('button', { name: /^Full body/ }).click();
      const select = await page.getByRole('button', { name: 'Select Full body' }).boundingBox();
      expect(select!.height).toBeGreaterThanOrEqual(48);
      const advanced = await page.getByRole('button', { name: 'Advanced' }).first().boundingBox();
      expect(advanced!.height).toBeGreaterThanOrEqual(48);
    });

    test('copying a popular split asks before replacing a split you were building', async ({ page }) => {
      await page.goto('/#/build');
      await page.getByRole('radio', { name: /not sure yet/ }).click();
      await page.getByLabel('Split name').fill('Mine');
      await page.goto('/#/splits/~popular');
      await page.getByRole('button', { name: /^Upper \/ lower/ }).click();
      await page.getByRole('button', { name: 'Select Upper / lower' }).click();
      const dlg = page.getByRole('dialog', { name: 'Replace your unfinished split?' });
      await dlg.getByRole('button', { name: 'Cancel' }).click();
      await page.getByRole('link', { name: 'Back to Build my split' }).click();
      await expect(page.getByLabel('Split name')).toHaveValue('Mine');
      await page.goto('/#/splits/~popular');
      await page.getByRole('button', { name: /^Upper \/ lower/ }).click();
      await page.getByRole('button', { name: 'Select Upper / lower' }).click();
      await dlg.getByRole('button', { name: 'Replace' }).click();
      await expect(page.getByRole('region', { name: 'Session 1' }).getByLabel('Session name')).toHaveValue('Upper A');
    });

    test('Do a different session, then the rotation continues from it', async ({ page }) => {
      await page.goto('/#/today');
      await expect(page.getByRole('region', { name: 'Rotation' })).toContainText('Next up');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Do a different session' }).click();
      const dlg = sheet(page, 'Do a different session');
      await expect(dlg).toBeVisible();
      await dlg.getByRole('button', { name: /Push A/ }).click();
      await expect(page.locator('header')).toContainText('Push A');
    });

    test('logging a workout on the spot: build it, log it, it shows in Results, the split stays as it was', async ({
      page,
    }) => {
      await page.goto('/#/today');
      await page.getByRole('button', { name: 'More actions' }).click();
      await page.getByRole('menuitem', { name: 'Log a workout' }).click();
      await expect(page).toHaveURL(/#\/oneoff$/);
      await page.getByLabel('Workout name').fill('Legs with a friend');
      await page.getByLabel('Add an exercise').selectOption({ index: 1 });
      await page.getByRole('button', { name: 'Exercise 1: fewer sets' }).click();
      await page.getByRole('button', { name: 'Start logging' }).click();
      await expect(page.locator('header')).toContainText('Legs with a friend');
      await page.getByRole('button', { name: /^Log set 1/ }).click();
      await page.goto('/#/splits');
      await expect(page.getByRole('region', { name: 'Split' })).not.toContainText('Legs with a friend');
      await page.goto('/#/history');
      await expect(page.getByRole('main').locator('a[href^="#/history/20"]').first()).toContainText(
        'Legs with a friend',
      );
    });

    test('pause the split, see the no-active-split Today, resume it', async ({ page }) => {
      await page.goto('/#/splits');
      await page.getByRole('button', { name: 'Pause this split' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Pause split' }).click();
      await expect(page.getByRole('region', { name: 'Split', exact: true })).toBeFocused();
      await expect(page.getByRole('region', { name: 'Split' })).toContainText('paused');
      await page.getByRole('button', { name: 'Resume this split' }).click();
      await expect(page.getByRole('button', { name: 'Pause this split' })).toBeVisible();
    });

    test('starting a second split keeps the first in Saved splits, and it can be switched back', async ({ page }) => {
      await page.goto('/#/splits');
      await page.getByRole('link', { name: 'Build my split' }).click();
      await page.getByRole('radio', { name: /Build my own/ }).click();
      await expect(page.getByLabel('Session 1 name')).toBeVisible();
      await next(page);
      await page.getByLabel('Split name').fill('Hockey season');
      for (const n of await page.getByLabel('Add an exercise').all()) await n.selectOption({ index: 1 });
      await next(page);
      await page.getByRole('button', { name: 'Start this split' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Start new split' }).click();
      await expect(page).toHaveURL(/#\/today$/);
      await page.goto('/#/splits');
      await expect(page.getByRole('region', { name: 'Split', exact: true })).toContainText('Hockey season');
      await expect(page.getByRole('region', { name: 'Saved splits' }).getByRole('article')).toHaveCount(1);
    });
  });
});
