import { expect, test, type Page } from '@playwright/test';
import { more, appHooks, filterSheet } from './helpers';

/** Exercises the list shows at first: free-exercise-db (897) plus the hand-written ones that are not old names of those. */
const TOTAL = 933;
/** Any narrowed count out of the whole list (the exact number follows the catalog). */
const narrowed = () => new RegExp(`^(?!${TOTAL} )\\d+ of ${TOTAL} exercises$`);

// Silo: Exercise library. Run alone with `pnpm e2e --grep @library`.
appHooks();

const openFilter = async (page: Page) => {
  await page.getByRole('button', { name: /^Filter/ }).click();
  const sheet = filterSheet(page);
  await expect(sheet).toBeVisible();
  return {
    sheet,
    box: () => sheet.boundingBox(),
    check: (name: RegExp) => sheet.getByLabel(name).check(),
    button: (name: string | RegExp) => sheet.locator('button', { hasText: name }),
  };
};

test.describe('Exercise library', { tag: '@library' }, () => {
  test.describe('exercises: search, filters, detail', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const count = (page: Page, text: string | RegExp) =>
      expect(page.getByRole('status').filter({ hasText: 'exercises' })).toHaveText(text);
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await more(page, /^Exercises/);
      await count(page, `${TOTAL} of ${TOTAL} exercises`);
    });

    test('search matches names, aliases and muscles', async ({ page }) => {
      const search = page.getByLabel('Search exercises');
      await search.fill('pulldown');
      await count(page, narrowed());
      await search.fill('pec deck'); // old name of Butterfly
      await count(page, narrowed());
      await expect(page.getByRole('link', { name: 'Butterfly' })).toBeVisible();
      await search.fill('calves'); // muscle
      await count(page, narrowed());
      await expect(page.getByRole('link', { name: /Calf/ }).first()).toBeVisible();
    });

    test('Filter opens a bottom sheet; picks become tags that narrow the list and can be dismissed; facets combine', async ({
      page,
    }) => {
      expect((await page.getByRole('button', { name: 'Filter' }).boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const first = await openFilter(page);
      const box = (await first.box())!;
      expect(box.y + box.height).toBeGreaterThan(739); // stuck to the bottom of 740
      expect((await first.button(/Show/).boundingBox())!.width).toBeGreaterThan(box.width - 2 * 20); // under 420 px the primary fills the sheet
      await first.check(/Machine/);
      await expect(first.button(/Show \d+ results/)).toBeVisible();
      await first.button(/Show/).click();
      await expect(first.sheet).toBeHidden();
      await expect(page.getByRole('toolbar', { name: 'Active filters' }).getByText('Machine')).toBeVisible();
      await count(page, narrowed());
      const again = await openFilter(page);
      await again.check(/Chest/);
      await again.check(/Lats/); // multi-select within a facet
      await again.button(/Show/).click();
      await count(page, narrowed()); // machine AND (chest OR lats)
      await page.getByRole('button', { name: 'Remove filter Machine' }).click();
      await expect(page.getByRole('button', { name: 'Remove filter Machine' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Remove filter Chest' })).toBeVisible();
      const last = await openFilter(page);
      await last.button('Clear').click();
      await last.button(/Show/).click();
      await count(page, `${TOTAL} of ${TOTAL} exercises`);
    });

    test('the Filter sheet is a centred dialog clear of the bottom edge at 820 px, not a bottom drawer', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 820, height: 1180 });
      const { sheet, box } = await openFilter(page);
      await page.waitForTimeout(400); // the open animation
      const dialog = (await box())!;
      await expect(sheet).toBeVisible();
      // Centred in the window less its scrollbar, which takes up to 15 px.
      expect(Math.abs(dialog.x + dialog.width / 2 - 410), 'centred').toBeLessThan(10);
      expect(dialog.y + dialog.height, 'clear of the bottom edge').toBeLessThan(1180 - 8);
    });

    test('the Filter bottom sheet takes focus and is not hidden from assistive technology (#218)', async ({ page }) => {
      const { sheet } = await openFilter(page);
      await expect(sheet).toBeFocused();
      await expect(sheet).not.toHaveAttribute('aria-hidden', 'true');
      await expect(sheet.getByRole('button', { name: /^Show/ })).toBeVisible();
    });

    test('Filter opens a dialog from 600 px', async ({ page }) => {
      await page.setViewportSize({ width: 820, height: 1180 });
      const filter = await openFilter(page);
      const box = (await filter.box())!;
      expect(box.y + box.height).toBeLessThan(1180 - 20); // floats, not stuck to the bottom
      expect(box.x).toBeGreaterThan(20);
    });

    test('clear empty state', async ({ page }) => {
      await page.getByLabel('Search exercises').fill('zzzz');
      await count(page, `0 of ${TOTAL} exercises`);
      await expect(page.getByText('No exercises match')).toBeVisible();
      await page.getByRole('button', { name: 'Clear search and filters' }).click();
      await count(page, `${TOTAL} of ${TOTAL} exercises`);
    });

    test('rows and buttons are at least 48 px tall', async ({ page }) => {
      await page.getByLabel('Search exercises').fill('Cable Curl');
      for (const target of [
        page.getByLabel('Search exercises').locator('..'),
        page.getByRole('button', { name: 'Filter' }),
        page.getByRole('link', { name: 'Add exercise' }),
        page.getByRole('link', { name: 'Cable Curl' }).first(),
      ])
        expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    });

    test('filter sheet works left-handed and in dark mode', async ({ page }) => {
      await page.evaluate(() =>
        localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true })),
      );
      await page.setViewportSize({ width: 820, height: 1180 }); // the buttons sit side by side from 420 px
      await page.reload();
      await count(page, `${TOTAL} of ${TOTAL} exercises`);
      const filter = await openFilter(page);
      for (const b of [filter.button('Clear'), filter.button(/Show/)])
        await expect.poll(async () => (await b.boundingBox())!.height).toBeGreaterThanOrEqual(48); // after the dialog has finished growing in
      expect((await filter.button('Clear').boundingBox())!.x).toBeGreaterThan(
        (await filter.button(/Show/).boundingBox())!.x,
      ); // mirrored
    });

    test('detail: from the list, with history, best set and progress; Back returns; bottom nav stays', async ({
      page,
    }) => {
      await page.getByLabel('Search exercises').fill('cable curl');
      await page
        .getByRole('link', { name: /^Cable Curl/ })
        .first()
        .click();
      await expect(page).toHaveURL(/#\/exercises\/Cable%20Curl$/);
      await expect(page.locator('header')).toContainText('Cable Curl');
      await expect(page.getByRole('region', { name: 'Details' })).toContainText('Also called');
      await expect(page.getByRole('region', { name: 'Instructions and form cues' })).toContainText(
        'No instructions yet',
      );
      await expect(page.getByRole('region', { name: 'References and form links' })).toContainText('No links');
      await expect(page.getByRole('region', { name: 'Your history' })).toContainText('Best set');
      await expect(page.getByRole('region', { name: 'Your history' })).toContainText('20 × 9');
      await expect(page.getByRole('region', { name: 'Your history' })).toContainText("Dec. 8 '26");
      await expect(page.getByRole('img', { name: /Top set weight over time/ })).toBeVisible();
      await expect(nav(page)).toBeVisible();
      await expect(nav(page).getByRole('link', { name: 'More', exact: true })).toHaveAttribute('aria-current', 'page');
      await page.goBack();
      await expect(page.getByLabel('Search exercises')).toBeVisible();
    });

    test("the title bar's Back returns the list to where it was scrolled (#752)", async ({ page }) => {
      await page.evaluate(() => window.scrollTo(0, 3000));
      const before = await page.evaluate(() => window.scrollY);
      expect(before).toBeGreaterThan(1000);
      const row = page.locator('main a[href^="#/exercises/"]');
      await row.nth(20).evaluate(el => (el as HTMLElement).click()); // a click would scroll the row into view first
      await expect(page).toHaveURL(/#\/exercises\/./);
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page.getByLabel('Search exercises')).toBeVisible();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 5);
    });

    test('detail for an exercise with no history, an unknown id', async ({ page }) => {
      await page.goto('/#/exercises/Leg%20Press');
      await expect(page.getByRole('region', { name: 'Your history' })).toContainText('Not logged yet');
      await expect(page.getByText('Not enough history yet')).toBeVisible();
      await page.goto('/#/exercises/Nope');
      await expect(page.getByText('No such exercise')).toBeVisible();
      await expect(page.getByRole('link', { name: 'All exercises' })).toBeVisible();
    });

    test('Details on Today opens the exercise over the workout, which keeps what was typed (#739, #741)', async ({
      page,
    }) => {
      await page.goto('/#/today');
      const reps = page.getByRole('textbox', { name: 'Reps' });
      await reps.fill('9');
      await page.getByRole('button', { name: 'Details for Underhand Lat Pulldown' }).click();
      const peek = page.getByRole('dialog', { name: 'Underhand Lat Pulldown' });
      await expect(peek).toBeVisible();
      await expect(page).toHaveURL(/#\/today$/);
      await peek.getByRole('button', { name: 'Close exercise' }).click();
      await expect(peek).toBeHidden();
      await expect(reps).toHaveValue('9');
      // The system Back closes it too and stays on the workout.
      await page.getByRole('button', { name: 'Details for Underhand Lat Pulldown' }).click();
      await expect(peek).toBeVisible();
      await page.goBack();
      await expect(peek).toBeHidden();
      await expect(page).toHaveURL(/#\/today$/);
      await expect(reps).toHaveValue('9');
    });
  });

  test.describe('list and detail side by side', () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto('/#/exercises');
    });

    test('from 1024 px the list and the picked exercise show side by side, with no Back', async ({ page }) => {
      await expect(page.getByText('Pick an exercise to see it here.')).toBeVisible();
      await page.getByLabel('Search exercises').fill('cable curl');
      await page
        .getByRole('link', { name: /^Cable Curl/ })
        .first()
        .click();
      await expect(page).toHaveURL(/#\/exercises\/Cable%20Curl$/);
      const list = await page.getByLabel('Search exercises').boundingBox();
      const detail = page.getByRole('region', { name: 'Your history' });
      await expect(detail).toContainText('Best set');
      expect((await detail.boundingBox())!.x).toBeGreaterThan(list!.x + list!.width); // the detail is right of the list
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Exercises');
      await expect(page.getByRole('heading', { level: 2, name: 'Cable Curl' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveCount(0);
      await expect(page.getByLabel('Search exercises')).toHaveValue('cable curl'); // picking keeps the search
      await expect(page.getByRole('link', { name: /^Cable Curl/ }).first()).toHaveAttribute('aria-current', 'page'); // the open row
      await expect(page.getByRole('region', { name: 'Cable Curl' })).toBeVisible(); // the pane is named by its heading
    });

    test('left-handed: the list is on the right and the exercise heading row is mirrored', async ({ page }) => {
      await page.evaluate(() => localStorage.setItem('tallylift.settings', JSON.stringify({ leftHanded: true })));
      await page.goto('/#/exercises/Cable%20Curl');
      await page.reload();
      const pane = page.getByRole('region', { name: 'Cable Curl' });
      const edit = (await pane.getByRole('link', { name: 'Edit exercise' }).boundingBox())!;
      const name = (await pane.getByRole('heading', { level: 2, name: 'Cable Curl' }).boundingBox())!;
      expect(edit.x).toBeLessThan(name.x); // Edit moves to the start in left-handed mode
    });

    test('an unknown id shows No such exercise beside the list', async ({ page }) => {
      await page.goto('/#/exercises/Nope');
      await expect(page.getByText('No such exercise')).toBeVisible();
      await expect(page.getByLabel('Search exercises')).toBeVisible();
      await expect(page.getByRole('link', { name: 'All exercises' })).toHaveCount(0); // the list is already beside it
    });
  });

  test.describe('CRUD: exercises', () => {
    const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
    const add = async (page: Page, name: string, extra: Record<string, string> = {}) => {
      await more(page, /^Exercises/);
      await page.getByRole('link', { name: 'Add exercise' }).click();
      await page.getByLabel(/^Name/).fill(name);
      for (const [label, value] of Object.entries(extra)) await page.getByLabel(label, { exact: true }).fill(value);
      await page.getByRole('button', { name: 'Add exercise' }).click();
    };
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 740 });
    });

    test('add a custom exercise with cues and a link; it appears in the list, search and Quick add', async ({
      page,
    }) => {
      await add(page, 'Kneeling Rope Pull', {
        Aliases: 'rear delt pull',
        'Form cues': 'Elbows high\nPull to forehead',
        'Form links': 'Technique | https://example.com/kneeling-rope-pull',
      });
      await expect(page.locator('header')).toContainText('Kneeling Rope Pull');
      await expect(page.getByRole('status', { name: 'Notification' })).toContainText('Added Kneeling Rope Pull');
      await expect(page.getByRole('region', { name: 'Instructions and form cues' })).toContainText('Pull to forehead');
      await expect(page.getByRole('link', { name: 'Technique' })).toHaveAttribute(
        'href',
        'https://example.com/kneeling-rope-pull',
      );
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page.getByText(`${TOTAL + 1} of ${TOTAL + 1} exercises`)).toBeVisible();
      await page.getByLabel('Search exercises').fill('rear delt pull'); // alias
      await expect(page.getByRole('link', { name: 'Kneeling Rope Pull' })).toBeVisible();
      await page.goto('/#/profile/quick-add');
      const picker = page.getByRole('combobox', { name: 'Exercise' });
      await picker.click();
      await picker.pressSequentially('Kneeling Rope');
      await expect(page.getByRole('option', { name: 'Kneeling Rope Pull' })).toHaveCount(1);
    });

    // Fluent copies the provider's class onto a popup's portal; a full-height layout class there made a click on the list close it at once.
    for (const how of ['click', 'tap'] as const) {
      test(`a dropdown opens on a ${how} and picks an option`, async ({ page }) => {
        await more(page, /^Exercises/);
        await page.getByRole('link', { name: 'Add exercise' }).click();
        const equipment = page.getByRole('combobox', { name: 'Equipment' });
        await (how === 'tap' ? equipment.tap() : equipment.click());
        const options = page.getByRole('option');
        await expect(options.first()).toBeVisible();
        expect(await options.count()).toBeGreaterThan(1);
        const picked = ((await options.nth(1).textContent()) ?? '').trim();
        await options.nth(1).click();
        await expect(options.first()).toBeHidden();
        await expect(equipment).toContainText(picked);
      });
    }

    test('validation: name required, duplicate names and bad links are rejected with clear messages', async ({
      page,
    }) => {
      await more(page, /^Exercises/);
      await page.getByRole('link', { name: 'Add exercise' }).click();
      await page.getByRole('button', { name: 'Add exercise' }).click();
      await expect(page.getByText('Name is required')).toBeVisible();
      await page.getByLabel(/^Name/).fill('cable curl');
      await page.getByRole('button', { name: 'Add exercise' }).click();
      await expect(page.getByText('already exists')).toBeVisible();
      await page.getByLabel(/^Name/).fill('Fresh');
      await page.getByLabel('Form links').fill('nonsense');
      await page.getByRole('button', { name: 'Add exercise' }).click();
      await expect(page.getByText(/is not a link/)).toBeVisible();
      await expect(page.locator('header')).toContainText('Add exercise'); // still on the form
    });

    test('edit and rename keeps the old name as an alias; the form works at 360 px', async ({ page }) => {
      await page.goto('/#/exercises/Cable%20Curl/edit');
      await page.getByLabel(/^Name/).fill('Cable Biceps Curl');
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.locator('header')).toContainText('Cable Biceps Curl');
      await expect(page.getByRole('region', { name: 'Details' })).toContainText('Cable Curl'); // old name kept as an alias
      await expect(page.getByRole('region', { name: 'Your history' })).toContainText('Best set'); // history still attached
    });

    test('archive hides it from the list and pickers; restore and Undo bring it back', async ({ page }) => {
      await page.goto('/#/exercises/Leg%20Press');
      await page.getByRole('button', { name: 'Archive' }).click();
      const confirm = page.getByRole('dialog', { name: 'Archive Leg Press?' });
      await expect(confirm).toBeVisible(); // asks first
      await confirm.getByRole('button', { name: 'Archive' }).click();
      await expect(page.getByRole('status', { name: 'Notification' })).toContainText('Archived Leg Press');
      await expect(page.getByText(/Archived: hidden from pickers/)).toBeVisible();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await expect(page.getByText(`${TOTAL - 1} of ${TOTAL - 1} exercises`)).toBeVisible();
      const filter = await openFilter(page);
      await filter.check(/Show archived \(1\)/);
      await filter.button(/Show/).click();
      await page.getByLabel('Search exercises').fill('Leg Press');
      await expect(page.getByRole('link', { name: /^Leg Press/ })).toContainText('archived');
      await page.getByRole('link', { name: /^Leg Press/ }).click();
      await page.getByRole('button', { name: 'Restore' }).click();
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await page.getByLabel('Search exercises').fill('');
      await expect(page.getByText(`${TOTAL} of ${TOTAL} exercises`)).toBeVisible();
    });

    test('form: Cancel and Save are at least 48 px tall, with 12 px between them', async ({ page }) => {
      await page.goto('/#/exercises/Cable%20Curl/edit');
      const cancel = page.getByRole('link', { name: 'Cancel' });
      const save = page.getByRole('button', { name: 'Save changes' });
      for (const b of [cancel, save, page.getByRole('link', { name: 'Back' })])
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const [c, v] = [(await cancel.boundingBox())!, (await save.boundingBox())!];
      expect(Math.round(c.y - (v.y + v.height))).toBe(12); // stacked at 360 px: Save above Cancel
    });

    test('form: leaving with unsaved changes asks; Keep editing stays, Discard leaves without saving', async ({
      page,
    }) => {
      await page.goto('/#/exercises/new');
      await page.getByLabel(/^Name/).fill('Never Saved');
      await page.getByRole('link', { name: 'Cancel' }).click();
      await expect(page.getByRole('dialog')).toContainText('Discard your changes?');
      await page.getByRole('button', { name: 'Keep editing' }).click();
      await expect(page.getByLabel(/^Name/)).toHaveValue('Never Saved');
      await page.getByRole('link', { name: 'Back', exact: true }).click();
      await page.getByRole('button', { name: 'Discard changes' }).click();
      await expect(page.getByLabel('Search exercises')).toBeVisible();
      await page.getByLabel('Search exercises').fill('never saved');
      await expect(page.getByRole('link', { name: 'Never Saved' })).toHaveCount(0);
    });

    test('detail: buttons are at least 48 px tall, with 12 px between them', async ({ page }) => {
      await page.goto('/#/exercises/Leg%20Press');
      const archive = page.getByRole('button', { name: 'Archive' });
      const del = page.getByRole('button', { name: 'Delete' });
      for (const b of [
        archive,
        del,
        page.getByRole('link', { name: 'Edit exercise' }),
        page.getByRole('link', { name: 'Back' }),
      ])
        expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      const [a, d] = [(await archive.boundingBox())!, (await del.boundingBox())!];
      expect(Math.round(d.y - (a.y + a.height))).toBe(12); // stacked at 360 px: Archive above Delete
    });

    test('delete: only custom, unused exercises; confirmation first; Undo restores', async ({ page }) => {
      await page.goto('/#/exercises/Cable%20Curl');
      await expect(page.getByRole('button', { name: 'Delete' })).toBeDisabled(); // built in and used
      await add(page, 'Temp Move');
      await page.getByRole('button', { name: 'Delete' }).click();
      await expect(page.getByRole('dialog', { name: 'Delete Temp Move?' })).toBeVisible();
      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.locator('header')).toContainText('Temp Move');
      await page.getByRole('button', { name: 'Delete' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
      await expect(page.getByRole('status', { name: 'Notification' })).toContainText('Deleted Temp Move');
      await page.getByLabel('Search exercises').fill('');
      await expect(page.getByText(`${TOTAL} of ${TOTAL} exercises`)).toBeVisible();
      await page.getByRole('button', { name: 'Undo' }).click();
      await page.getByLabel('Search exercises').fill('temp move');
      await expect(page.getByRole('link', { name: 'Temp Move' })).toBeVisible();
    });

    test('a data change survives reload, and the toast clears the bar (left-handed + dark)', async ({ page }) => {
      await page.evaluate(() =>
        localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'dark', leftHanded: true })),
      );
      await page.reload();
      await add(page, 'Persist Me');
      const toast = (await page.getByRole('status', { name: 'Notification' }).boundingBox())!;
      expect(toast.y + toast.height).toBeLessThanOrEqual((await nav(page).boundingBox())!.y);
      await page.reload();
      await page.goto('/#/exercises');
      await page.getByLabel('Search exercises').fill('persist');
      await expect(page.getByRole('link', { name: 'Persist Me' })).toBeVisible();
    });
  });
});
