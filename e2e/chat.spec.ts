import { expect, test, type Page, type Route } from '@playwright/test';
import { mockChat } from './chat-mock';
import { appHooks, clearErrors, more, heading } from './helpers';

// Silo: the AI coach. This file holds its settings part (#127), its sheet and side panel (#168), its conversation (#174), its action line and Undo (#175), its confirm card (#176), its delete card (#177), its session and rotation cards (#179), its batch card (#180) and its button (#130).
// Run alone with `pnpm e2e --grep @chat`. api.anthropic.com is always mocked: no real call, no real key.
appHooks();

const KEY = 'sk-ant-e2e-secret-x7Qa';

/** Answers the key check (`GET /v1/models`) as `status`, and keeps every request it was asked. */
async function mockAnthropic(page: Page, status: number | 'offline') {
  const seen: string[] = [];
  await page.route('https://api.anthropic.com/**', (route: Route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
          'access-control-allow-methods': '*',
        },
      });
    }
    seen.push(`${req.method()} ${new URL(req.url()).pathname}`);
    if (status === 'offline') return route.abort('failed');
    return route.fulfill({
      status,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(
        status === 200
          ? { data: [], has_more: false, first_id: null, last_id: null }
          : { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } },
      ),
    });
  });
  return seen;
}

const storage = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)!])));

test.describe('AI coach settings', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
  });

  test('More has an AI coach row; with no key it says Not set up and Set up opens About', async ({ page }) => {
    await more(page, /AI coach/);
    await expect(page).toHaveURL(/#\/more\/coach$/);
    await expect(page.getByRole('heading', { name: 'AI coach', level: 1 })).toBeVisible();
    await expect(page.getByText('Not set up')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove key' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Set up the AI coach' }).click();
    await expect(page).toHaveURL(/#\/more\/coach\/about$/);
  });

  test('About covers every point and its links open in the browser', async ({ page }) => {
    await page.goto('/#/more/coach/about');
    for (const name of [
      'What it does',
      'Your own API key',
      'What it costs',
      "It's optional",
      'How to get a key',
      'Privacy',
    ]) {
      await expect(page.getByRole('heading', { name })).toBeVisible();
    }
    await expect(page.getByText("isn't part of a Claude Pro or Max subscription")).toBeVisible();
    await expect(page.getByText(/never in your data folder or on GitHub/)).toBeVisible();
    const links = page.getByRole('heading', { name: 'How to get a key' }).locator('..').getByRole('link');
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('href', /^https:\/\/platform\.claude\.com/);
    }
    await page.getByRole('link', { name: 'Get started' }).click();
    await expect(page).toHaveURL(/#\/more\/coach\/key$/);
    await expect(page.getByRole('heading', { name: 'Add your API key', level: 1 })).toBeVisible();
  });

  test('the first time, the key form sends the person to About first; Back goes up', async ({ page }) => {
    await page.goto('/#/more/coach/key');
    await expect(page).toHaveURL(/#\/more\/coach\/about$/);
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/#\/more\/coach$/);
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/#\/more$/);
  });

  test('a bad key shows its message and saves nothing; a good one is saved and shown as Ready', async ({ page }) => {
    const bad = await mockAnthropic(page, 401);
    await page.goto('/#/more/coach/about');
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByText(/Anthropic didn't accept this key/)).toBeVisible();
    expect(bad).toEqual(['GET /v1/models']);
    expect(JSON.stringify(await storage(page))).not.toContain(KEY);

    await page.unroute('https://api.anthropic.com/**');
    await mockAnthropic(page, 200);
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page).toHaveURL(/#\/more\/coach$/);
    await expect(page.getByRole('status').getByText('Key checked. The AI coach is ready')).toBeVisible();
    await expect(page.getByText('Ready', { exact: true })).toBeVisible();
    await expect(page.getByText('Opus 5.5 · key ending x7Qa')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Opus 5.5 · key ending x7Qa')).toBeVisible();
    clearErrors(); // the browser logged the 401 the first check was given on purpose
  });

  test('offline shows its message and saves nothing', async ({ page }) => {
    await mockAnthropic(page, 'offline');
    await page.goto('/#/more/coach/about');
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByText(/Couldn't reach Anthropic/)).toBeVisible();
    expect(JSON.stringify(await storage(page))).not.toContain(KEY);
    clearErrors(); // the browser logged the failed request on purpose
  });

  test('replace the key, pick a model, then remove the key after a confirm', async ({ page }) => {
    await mockAnthropic(page, 200);
    await page.goto('/#/more/coach/about');
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByText('key ending x7Qa')).toBeVisible();

    await page.getByRole('link', { name: /Replace key/ }).click();
    await expect(page.getByRole('heading', { name: 'Replace API key', level: 1 })).toBeVisible();
    await page.getByLabel('Anthropic API key').fill('sk-ant-e2e-second-Zz91');
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByRole('status').getByText('Key replaced')).toBeVisible();
    await expect(page.getByText('key ending Zz91')).toBeVisible();

    await page.getByRole('radio', { name: /Sonnet 5.5/ }).check();
    await expect(page.getByText('Sonnet 5.5 · key ending Zz91')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('radio', { name: /Sonnet 5.5/ })).toBeChecked();

    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByRole('dialog', { name: 'Remove your API key?' })).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('key ending Zz91')).toBeVisible();
    await page.getByRole('button', { name: 'Remove' }).click();
    await page.getByRole('button', { name: 'Remove key' }).click();
    await expect(page.getByRole('status').getByText('Key removed from this device')).toBeVisible();
    await expect(page.getByText('Not set up')).toBeVisible();
    expect(JSON.stringify(await storage(page))).not.toContain('Zz91');
  });

  test('the key never appears in the data folder', async ({ page }) => {
    await mockAnthropic(page, 200);
    // A write makes the browser demo save its data folder to localStorage, where the test can read it.
    await page.getByRole('button', { name: 'Log set 1' }).click();
    await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
    await page.goto('/#/more/coach/about');
    await page.getByRole('link', { name: 'Get started' }).click();
    await page.getByLabel('Anthropic API key').fill(KEY);
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByText('key ending x7Qa')).toBeVisible();
    const saved = await storage(page);
    // The browser demo's data folder is the `tallylift.demoFiles` entry: the key is in no file of it, nor in any other entry but its own.
    expect(saved['tallylift.demoFiles']).toBeTruthy();
    expect(saved['tallylift.demoFiles']).not.toContain(KEY);
    expect(
      Object.entries(saved)
        .filter(([, v]) => v.includes(KEY))
        .map(([k]) => k),
    ).toEqual(['tallylift.secret.tallylift.anthropic-key']);
  });
});

// The sheet and side panel (#168). These tests open it through its store; the button's own tests are below (#130).
const surface = (page: Page) => page.locator('[data-surface]');
const openChat = (page: Page) =>
  page.evaluate(async () =>
    (await import(/* @vite-ignore */ '/src/features/chat/useChatStore' + '.ts')).chatStore.getState().open(),
  );
const content = (page: Page) => page.locator('.tl-ChatFrame__content');
const width = async (page: Page) => (await content(page).boundingBox())!.width;

test.describe('AI coach sheet and side panel', { tag: '@chat' }, () => {
  test('360 px: a bottom sheet that Close, Escape and the scrim close', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openChat(page);
    await expect(surface(page)).toHaveAttribute('data-surface', 'sheet');
    await expect
      .poll(async () => {
        const b = (await surface(page).boundingBox())!;
        return Math.round(b.y + b.height);
      })
      .toBe(740);
    expect((await surface(page).boundingBox())!.height).toBeGreaterThan(740 * 0.9);

    await page.getByRole('button', { name: 'Close' }).click();
    await expect(surface(page)).toHaveCount(0);

    await openChat(page);
    await page.keyboard.press('Escape');
    await expect(surface(page)).toHaveCount(0);

    await openChat(page);
    await page.mouse.click(180, 10); // the scrim above the sheet
    await expect(surface(page)).toHaveCount(0);
  });

  test('the header has a title and a Close button of 48 px, and no New conversation yet', async ({ page }) => {
    await openChat(page);
    await expect(page.getByRole('heading', { name: 'AI coach', exact: true })).toBeVisible();
    // The conversation mounts once the athlete is known and the sheet may still be sliding in: poll for its final size.
    const size = async () => (await page.getByRole('button', { name: 'Close' }).boundingBox())!;
    await expect.poll(async () => Math.round((await size()).width)).toBeGreaterThanOrEqual(48);
    await expect.poll(async () => Math.round((await size()).height)).toBeGreaterThanOrEqual(48);
    await expect(page.getByRole('button', { name: 'New conversation' })).toHaveCount(0);
  });

  for (const how of ['Close', 'Escape', 'scrim'] as const) {
    test(`${how} returns focus to the element that opened it and leaves the scroll alone`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 500 });
      await page.evaluate(() => window.scrollTo(0, 120));
      const before = await page.evaluate(() => scrollY);
      expect(before).toBeGreaterThan(0);
      const opener = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'More' });
      await opener.focus();
      await openChat(page);
      await expect(surface(page)).toBeVisible();
      if (how === 'Close') await page.getByRole('button', { name: 'Close' }).click();
      else if (how === 'Escape') await page.keyboard.press('Escape');
      else await page.mouse.click(180, 10);
      await expect(surface(page)).toHaveCount(0);
      await expect(opener).toBeFocused();
      expect(await page.evaluate(() => scrollY)).toBe(before);
    });
  }

  test('820 px: a side panel of 400 px over the content, with no scrim, and the screen still works', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 900 });
    const full = await width(page);
    await openChat(page);
    await expect(surface(page)).toHaveAttribute('data-surface', 'panel');
    await expect
      .poll(async () => {
        const b = (await surface(page).boundingBox())!;
        return Math.round(b.x + b.width);
      })
      .toBe(820); // after the slide-in
    expect((await surface(page).boundingBox())!.width).toBeCloseTo(400, 0);
    expect(await width(page)).toBe(full);
    // The screen behind takes taps: the navigation still goes to Results, and the panel stays open.
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Results' }).click();
    await expect(page).toHaveURL(/#\/history/);
    await expect(surface(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(surface(page)).toHaveCount(0);
  });

  test('1440 px: the panel sits beside the content, which narrows', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const full = await width(page);
    await openChat(page);
    await expect(surface(page)).toHaveAttribute('data-surface', 'inline');
    const box = (await surface(page).boundingBox())!;
    expect(box.width).toBeCloseTo(400, 0);
    expect(await width(page)).toBeCloseTo(full - 400, 0);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(surface(page)).toHaveCount(0);
    expect(await width(page)).toBeCloseTo(full, 0);
  });

  test('left-handed: the panel opens on the left and the header mirrors', async ({ page }) => {
    await page.evaluate(() =>
      localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'light', leftHanded: true })),
    );
    await page.reload();
    await page.setViewportSize({ width: 820, height: 900 });
    await openChat(page);
    await expect.poll(async () => Math.round((await surface(page).boundingBox())!.x)).toBe(0); // after the slide-in
    const title = (await page.getByRole('heading', { name: 'AI coach', exact: true }).boundingBox())!;
    const close = (await page.getByRole('button', { name: 'Close' }).boundingBox())!;
    expect(close.x).toBeLessThan(title.x);
  });

  test('left-handed at 1440 px: the panel sits on the left and the content on the right', async ({ page }) => {
    await page.evaluate(() =>
      localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'light', leftHanded: true })),
    );
    await page.reload();
    await page.setViewportSize({ width: 1440, height: 900 });
    await openChat(page);
    await expect(surface(page)).toHaveAttribute('data-surface', 'inline');
    const panel = (await surface(page).boundingBox())!;
    const main = (await content(page).boundingBox())!;
    expect(panel.x).toBeLessThan(main.x);
  });
});

/** The sample session's own day, so "today" has a workout with sets left. */
const DAY = '2026-12-11';

const send = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: 'Message the AI coach' }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
};

/** The `## Actual` section of the sample session's day, as written to the browser demo's files. */
const actual = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    const file = Object.entries(files).find(([k]) => k.endsWith('/log/2026-12-11.md'))?.[1] ?? '';
    return file.split('## Actual')[1]?.split(/^## /m)[0] ?? '';
  });

test.describe('AI coach conversation', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('opens on the empty chat above the composer', async ({ page }) => {
    await mockChat(page, []);
    await openChat(page);
    const sheet = page.getByRole('dialog', { name: 'AI coach' });
    await expect(sheet.getByRole('heading', { name: 'AI coach', level: 2 })).toBeVisible();
    await expect(sheet.getByRole('heading', { level: 3 })).toBeVisible();
    await expect(sheet.getByRole('textbox', { name: 'Message the AI coach' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'New conversation' })).toHaveCount(0);
  });

  test('the composer field is one button tall and centred with the buttons, and grows a line at a time', async ({
    page,
  }) => {
    await mockChat(page, []);
    await openChat(page);
    const sheet = page.getByRole('dialog', { name: 'AI coach' });
    const field = sheet.getByRole('textbox', { name: 'Message the AI coach' });
    const plus = sheet.getByRole('button', { name: 'Add to message' });
    // Both boxes are read in one page call, so nothing moves between them.
    const boxes = () =>
      field.evaluate(el => {
        const pill = el.closest('div') as HTMLElement;
        const mid = (r: DOMRect) => r.top + r.height / 2;
        const button = pill.querySelector('button') as HTMLElement;
        return {
          field: el.getBoundingClientRect().height,
          pill: pill.getBoundingClientRect().height,
          offset: Math.abs(mid(el.getBoundingClientRect()) - mid(button.getBoundingClientRect())),
        };
      });
    await expect(plus).toBeVisible();
    for (const draft of ['', 'hi']) {
      await field.fill(draft);
      // A pill is 48 px field + 4 px padding and 1 px border each side, with the field centred on the buttons.
      expect(await boxes()).toEqual({ field: 48, pill: 58, offset: 0 });
    }
    await field.fill('a long message that wraps onto a second line because the field is narrow here');
    const wrapped = (await boxes()).field;
    expect(wrapped).toBeGreaterThan(48);
    expect((wrapped - 48) % 20).toBe(0);
    await field.fill('1\n2\n3');
    expect((await boxes()).field).toBe(48 + 2 * 20);
  });

  test('a read-only question shows the streamed reply and writes nothing', async ({ page }) => {
    const before = await actual(page);
    const mock = await mockChat(page, [{ text: 'Your bench is up 2.5 kg since last month.' }]);
    await openChat(page);
    await send(page, 'How is my bench going?');
    const log = page.getByRole('log', { name: /conversation|transcript/i });
    await expect(log.getByText('How is my bench going?')).toBeVisible();
    await expect(log.getByText('Your bench is up 2.5 kg since last month.')).toBeVisible();
    expect(await mock.requests()).toHaveLength(1);
    expect(await actual(page)).toBe(before);
  });

  test('"80 for 8" logs the set and Train shows it without a reload', async ({ page }) => {
    const before = await actual(page);
    const mock = await mockChat(page, [
      { tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] },
      { text: 'Logged 80 kg for 8.' },
    ]);
    await openChat(page);
    await send(page, '80 for 8');
    await expect(page.getByRole('log').getByText('Logged 80 kg for 8.')).toBeVisible();
    const after = await actual(page);
    expect(after).not.toBe(before);
    expect(after).toContain('80');
    expect(await mock.requests()).toHaveLength(2);
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('table tbody tr').first()).toContainText('80');
  });

  test('Stop mid-reply keeps the text so far', async ({ page }) => {
    await mockChat(page, [{ text: 'Let me look at your last few sessions before I answer, ', stall: true }]);
    await openChat(page);
    await send(page, 'Review my week');
    const log = page.getByRole('log');
    await expect(log.getByText(/Let me look at your last/)).toBeVisible();
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
    await expect(log.getByText(/Let me look at your last/)).toBeVisible();
  });

  test('Stop keeps the sets already written', async ({ page }) => {
    const before = await actual(page);
    await mockChat(page, [
      { tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] },
      { text: 'Logged that, now checking your history for ', stall: true },
    ]);
    await openChat(page);
    await send(page, '80 for 8');
    await expect(page.getByRole('log').getByText(/Logged that, now checking/)).toBeVisible();
    await page.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
    expect(await actual(page)).not.toBe(before);
    await expect(page.getByRole('log').getByText(/Logged that, now checking/)).toBeVisible();
  });

  test('New conversation clears the transcript and the empty chat returns', async ({ page }) => {
    await mockChat(page, [{ text: 'Hello there.' }]);
    await openChat(page);
    await send(page, 'hi');
    await expect(page.getByRole('log').getByText('Hello there.')).toBeVisible();
    await page.getByRole('button', { name: 'New conversation' }).click();
    await expect(page.getByRole('log')).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: 'AI coach' }).getByRole('heading', { level: 3 })).toBeVisible();
  });
});

// The floating button (#130): the way in from every screen.
const coachButton = (page: Page) => page.getByRole('button', { name: 'AI coach' });
const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: new RegExp(`^${name}`) });
const leftHanded = async (page: Page) => {
  await page.evaluate(() =>
    localStorage.setItem('tallylift.settings', JSON.stringify({ theme: 'light', leftHanded: true })),
  );
  await page.reload();
};

// The action line and Undo (#175).
/** The sample session's day file, as written to the browser demo's files. */
const dayFile = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return Object.entries(files).find(([k]) => k.endsWith('/log/2026-12-11.md'))?.[1] ?? '';
  });

const logged = async (page: Page) => {
  await mockChat(page, [{ tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] }, { text: 'Done.' }]);
  await openChat(page);
  await send(page, '80 for 8');
  await expect(page.getByRole('log').getByText('Done.')).toBeVisible();
};

test.describe('AI coach action line and Undo', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('a write shows as one line with Undo named for it; Undo removes the set from the file and from Train', async ({
    page,
  }) => {
    await logged(page);
    const line = page.getByRole('log').getByRole('status');
    await expect(line).toContainText(/Logged .* 80 kg × 8, set \d/);
    expect(await dayFile(page)).toContain('80');

    await page.getByRole('button', { name: /^Undo .*80 kg × 8$/ }).click();
    await expect(line).toContainText('Undone');
    await expect(page.getByRole('button', { name: /^Undo/ })).toHaveCount(0);
    expect(await dayFile(page)).not.toContain('80');

    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('table tbody tr').first()).not.toContainText('80');
  });

  test('Undo after the file changed elsewhere says so, changes nothing and stays available', async ({ page }) => {
    await logged(page);
    // Train edits the same set: the file is no longer what the AI coach wrote.
    await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Edit set 1' }).click();
    await page.getByLabel('Reps', { exact: true }).fill('12');
    await page.getByRole('button', { name: 'Update set 1' }).click();
    const changed = await dayFile(page);
    expect(changed).toContain('80');
    await openChat(page);

    await page.getByRole('button', { name: /^Undo/ }).click();
    await expect(page.getByRole('log').getByRole('status')).toContainText('nothing was undone');
    expect(await dayFile(page)).toBe(changed);
    await expect(page.getByRole('button', { name: /^Undo/ })).toBeVisible();
  });
});

test.describe('AI coach button', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('reads "AI" with a chat icon and is announced as "AI coach"', async ({ page }) => {
    await tab(page, 'Results').click(); // Train has its steppers under the button at first scroll, so it yields there
    const button = coachButton(page);
    await expect(button).toBeVisible();
    await expect(button).toHaveText('AI');
    await expect(button.locator('svg')).toBeVisible();
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  });

  for (const screen of ['Train', 'Results', 'More']) {
    test(`on ${screen} it opens the AI coach, and closing returns to the same scroll position`, async ({ page }) => {
      await mockChat(page, []); // with a key: without one the button is gone once the AI coach has been opened
      await tab(page, screen).click();
      await page.setViewportSize({ width: 360, height: 500 });
      // The list fills in after the tab opens and the page grows: wait for its height to settle before scrolling.
      let height = 0;
      await expect
        .poll(async () => {
          const now = await page.evaluate(() => document.documentElement.scrollHeight);
          const settled = now === height;
          height = now;
          return settled;
        })
        .toBe(true);
      await page.evaluate(() => window.scrollTo(0, 80));
      const before = await page.evaluate(() => scrollY);
      await coachButton(page).click();
      await expect(page.getByRole('dialog', { name: 'AI coach' })).toBeVisible();
      await expect(page.locator('.tl-FloatingButton')).toHaveAttribute('aria-hidden', 'true'); // yields while the AI coach is open
      await page.getByRole('button', { name: 'Close' }).click();
      await expect(page.getByRole('dialog', { name: 'AI coach' })).toHaveCount(0);
      // Focus goes back to the button, unless the screen has a primary action under it: then it has faded out and must
      // not hold focus (an invisible stop that Enter still presses). Checked either way, once it has settled.
      await expect
        .poll(() =>
          page.evaluate(() => {
            const ai = document.querySelector('.tl-FloatingButton');
            const faded = ai?.getAttribute('aria-hidden') === 'true';
            return faded ? document.activeElement !== ai : document.activeElement === ai;
          }),
        )
        .toBe(true);
      expect(await page.evaluate(() => scrollY)).toBe(before);
    });
  }

  test("Train's … menu has an AI coach row that opens it", async ({ page }) => {
    // By keyboard: Fluent's menu throws on a mouseover that lands on its popover as it unmounts, which the e2e hooks fail on.
    await page.getByRole('button', { name: 'More actions' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'AI coach' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'AI coach' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'AI coach' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('button', { name: 'More actions' })).toBeFocused();
  });

  test('it yields under a Sheet, whose scrim must take the taps', async ({ page }) => {
    await page.getByRole('button', { name: 'More actions' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitem', { name: 'Do a different session' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Do a different session' })).toBeVisible();
    await expect(page.locator('.tl-FloatingButton')).toHaveAttribute('aria-hidden', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Do a different session' })).toHaveCount(0);
  });

  test("on Train it never sits over the weight stepper's plus and minus", async ({ page }) => {
    const button = page.locator('.tl-FloatingButton');
    const covered = () =>
      page.evaluate(() => {
        const ai = document.querySelector('.tl-FloatingButton')!;
        const box = ai.getBoundingClientRect();
        const hidden = ai.getAttribute('aria-hidden') === 'true';
        const steppers = [...document.querySelectorAll('button')].filter(b =>
          /(plus|minus)$/.test(b.getAttribute('aria-label') ?? ''),
        );
        const over = steppers.some(b => {
          const r = b.getBoundingClientRect();
          return r.left < box.right && box.left < r.right && r.top < box.bottom && box.top < r.bottom;
        });
        return over && !hidden;
      });
    await expect(button).toBeAttached();
    for (const y of [0, 150, 300, 450]) {
      await page.evaluate(top => scrollTo(0, top), y);
      await expect.poll(covered).toBe(false);
    }
  });

  test('on Train it fades out while Log set is under it', async ({ page }) => {
    const button = page.locator('.tl-FloatingButton');
    // Scroll Log set to the height of the button.
    await page.evaluate(() => {
      const set = [...document.querySelectorAll('button')].find(b => /^Log set/.test(b.textContent ?? ''))!;
      const ai = document.querySelector('.tl-FloatingButton')!;
      scrollBy(0, set.getBoundingClientRect().top - ai.getBoundingClientRect().top);
    });
    await expect(button).toHaveAttribute('aria-hidden', 'true');
  });

  test('it is not on the AI coach settings screens', async ({ page }) => {
    await more(page, /AI coach/);
    await expect(page.getByRole('heading', { name: 'AI coach', level: 1 })).toBeVisible();
    await expect(coachButton(page)).toHaveCount(0);
    await page.goto('/#/more/coach/about');
    await expect(coachButton(page)).toHaveCount(0);
  });

  test('with no key it shows until opened once', async ({ page }) => {
    await tab(page, 'Results').click(); // Train has its steppers under the button at first scroll, so it yields there
    await coachButton(page).click();
    await expect(page.getByRole('dialog', { name: 'AI coach' })).toBeVisible();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.tl-FloatingButton')).toHaveCount(0);
  });

  for (const hand of ['right', 'left'] as const) {
    test(`360 px, ${hand}-handed: it sits above the bar, on the ${hand}, clear of the bar`, async ({ page }) => {
      await tab(page, 'Results').click(); // Train has its steppers under the button at first scroll, so it yields there
      if (hand === 'left') await leftHanded(page);
      const b = (await coachButton(page).boundingBox())!;
      const bar = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
      expect(b.y + b.height).toBeLessThanOrEqual(bar.y - 16 + 1);
      if (hand === 'right') expect(360 - (b.x + b.width)).toBeCloseTo(16, 0);
      else expect(b.x).toBeCloseTo(16, 0);
    });
  }

  test('820 px: the content corner, 24 px in, clear of the rail', async ({ page }) => {
    await tab(page, 'Results').click(); // Train has its steppers under the button at first scroll, so it yields there
    await page.setViewportSize({ width: 820, height: 900 });
    const b = (await coachButton(page).boundingBox())!;
    const rail = (await page.getByRole('navigation', { name: 'Main' }).boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(rail.x + rail.width);
    expect(820 - (b.x + b.width)).toBeCloseTo(24, 0);
    expect(900 - (b.y + b.height)).toBeCloseTo(24, 0);
  });

  test('it fades out while a primary button is under it and comes back when that is gone', async ({ page }) => {
    await tab(page, 'Results').click(); // Train has its steppers under the button at first scroll, so it yields there
    await expect(coachButton(page)).toBeVisible();
    const b = (await coachButton(page).boundingBox())!;
    await page.evaluate(top => {
      const row = document.createElement('div');
      row.id = 'probe';
      row.setAttribute('data-primary-action', '');
      row.style.cssText = `position:fixed;left:0;width:100%;height:48px;top:${top}px;`;
      document.body.appendChild(row);
    }, b.y);
    const button = page.locator('.tl-FloatingButton');
    await expect(button).toHaveAttribute('aria-hidden', 'true');
    await expect(button).toHaveCSS('opacity', '0');
    await page.evaluate(() => document.getElementById('probe')!.remove());
    await expect(button).not.toHaveAttribute('aria-hidden', 'true');
    await expect(button).toHaveCSS('opacity', '1');
  });

  test('the same chat from Results: "80 for 8" logs to today\'s first exercise with sets left', async ({ page }) => {
    const before = await actual(page);
    await mockChat(page, [
      { tools: [['log_sets', { sets: [{ load: 80, reps: 8 }] }]] },
      { text: 'Logged 80 kg for 8.' },
    ]);
    await page.reload();
    await tab(page, 'Results').click();
    await coachButton(page).click();
    await send(page, '80 for 8');
    await expect(page.getByRole('log').getByText('Logged 80 kg for 8.')).toBeVisible();
    const after = await actual(page);
    expect(after).not.toBe(before);
    expect(after).toContain('80');
    await page.getByRole('button', { name: 'Close' }).click();
    await tab(page, 'Train').click();
    await expect(heading(page)).toContainText('Underhand Lat Pulldown');
    await expect(page.locator('table tbody tr').first()).toContainText('80');
  });
});

// What the AI coach says when it can't answer (#131): every state is a canned API reply, never a real call.
test.describe('AI coach states', { tag: '@chat' }, () => {
  const log = (page: Page) => page.getByRole('log');
  const ask = async (page: Page, replies: Parameters<typeof mockChat>[1]) => {
    await mockChat(page, replies);
    await openChat(page);
    await send(page, 'Bench 80 for 8');
  };

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('with no key: the pitch, no composer, and Set up opens the AI coach screen; Hide the AI button closes and keeps it hidden', async ({
    page,
  }) => {
    await mockChat(page, [], { key: false });
    await openChat(page);
    const sheet = page.getByRole('dialog', { name: 'AI coach' });
    await expect(sheet.getByRole('heading', { name: 'Set up the AI coach' })).toBeVisible();
    await expect(sheet.getByRole('textbox')).toHaveCount(0);
    await sheet.getByRole('button', { name: 'Hide the AI button' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.locator('.tl-FloatingButton')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.locator('.tl-FloatingButton')).toHaveCount(0);
    await page.goto('/#/more/coach');
    await page.getByRole('link', { name: 'Set up the AI coach' }).click();
    await expect(page).toHaveURL(/#\/more\/coach\/(about|key)$/);
    await expect(sheet).toBeHidden();
  });

  test('a bad key says so and Fix the key opens the key form', async ({ page }) => {
    await ask(page, [{ status: 401 }]);
    await expect(log(page).getByText("Anthropic didn't accept your API key.")).toBeVisible();
    await page.getByRole('button', { name: 'Fix the key' }).click();
    await expect(page).toHaveURL(/#\/more\/coach\/key$/);
  });

  test('out of credit says to top up, and Try again resends the same message', async ({ page }) => {
    await mockChat(page, [{ status: 402 }, { text: 'Logged.' }]);
    await openChat(page);
    await send(page, 'Bench 80 for 8');
    await expect(log(page).getByText(/out of credit/)).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(log(page).getByText('Logged.')).toBeVisible();
    await expect(log(page).getByText(/out of credit/)).toHaveCount(0);
    await expect(log(page).getByText('Bench 80 for 8')).toHaveCount(1);
  });

  test('offline says everything else still works, and the composer stays usable', async ({ page }) => {
    await ask(page, [{ offline: true }]);
    await expect(log(page).getByText(/You're offline/)).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Message the AI coach' })).toBeEnabled();
  });

  test('a rate limit says how long to wait', async ({ page }) => {
    // The SDK retries a 429 twice (waiting as the API says) before it gives up.
    const limited = { status: 429, retryAfter: 1 };
    await ask(page, [limited, limited, limited]);
    await expect(log(page).getByText(/Try again in 1 second\./)).toBeVisible();
  });

  test('overloaded says Claude is busy', async ({ page }) => {
    // The SDK retries a 529 twice before it gives up.
    await ask(page, [{ status: 529 }, { status: 529 }, { status: 529 }]);
    await expect(log(page).getByText('Claude is busy right now. Try again in a moment.')).toBeVisible();
  });

  test('a refusal says so, with no button to retry', async ({ page }) => {
    await ask(page, [{ stopReason: 'refusal' }]);
    await expect(log(page).getByText("The AI coach can't help with that.")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
  });

  test('too long offers a new conversation, which brings the empty chat back', async ({ page }) => {
    await ask(page, [{ stopReason: 'model_context_window_exceeded' }]);
    await expect(log(page).getByText('This conversation is too long to continue.')).toBeVisible();
    await page.getByRole('button', { name: 'New conversation' }).last().click();
    await expect(page.getByRole('heading', { name: 'What did you do, or what do you need?' })).toBeVisible();
  });

  test('a bad key: Fix the key checks a new one and returns to the chat, which still has the conversation', async ({
    page,
  }) => {
    await mockAnthropic(page, 200);
    await ask(page, [{ status: 401 }]);
    await expect(log(page).getByText("Anthropic didn't accept your API key.")).toBeVisible();
    await page.getByRole('button', { name: 'Fix the key' }).click();
    await expect(page).toHaveURL(/#\/more\/coach\/key$/);
    await page.getByLabel('Anthropic API key').fill('sk-ant-e2e-new-key-4t3x');
    await page.getByRole('button', { name: 'Check and save' }).click();
    await expect(page.getByRole('dialog', { name: 'AI coach' })).toBeVisible();
    await expect(log(page).getByText('Bench 80 for 8')).toBeVisible();
  });

  test('a change to a log that moved on says that change was not written, and Try again sends the message once more', async ({
    page,
  }) => {
    const before = await actual(page);
    await ask(page, [
      // The set is 20 x 8 in the file; the model saw something else, so the guard refuses.
      {
        tools: [
          [
            'edit_set',
            {
              date: '2026-12-04',
              exercise: 'Cable Curl',
              set: 1,
              expected: { load: 99, reps: 8 },
              load: 80, // a number the person typed, so no confirm card
            },
          ],
        ],
      },
      { text: 'It changed elsewhere.' },
      { text: 'Fixed.' },
    ]);
    await expect(log(page).getByText(/Your log changed on another device/)).toBeVisible();
    expect(await actual(page)).toBe(before);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(log(page).getByText('Fixed.')).toBeVisible();
    await expect(log(page).getByText(/Your log changed on another device/)).toHaveCount(0);
  });

  test('a command that finds nothing: the notice offers the names it found, and a button sends one', async ({
    page,
  }) => {
    const before = await actual(page);
    await ask(page, [
      // 2026-12-04's workout is done, so a set with no exercise named has nowhere to go: its exercises are the candidates.
      { tools: [['log_sets', { date: '2026-12-04', sets: [{ load: 80, reps: 8 }] }]] },
      { text: 'Which one did you mean?' },
      { text: 'Logged.' },
    ]);
    await expect(log(page).getByText(/that change was not written/)).toBeVisible();
    expect(await actual(page)).toBe(before);
    await log(page).getByRole('button', { name: 'Cable Curl' }).click();
    await expect(log(page).getByText('Logged.')).toBeVisible();
    await expect(log(page).getByText(/that change was not written/)).toHaveCount(0);
  });
});

// The confirm card (#176).
/** "same as last time" typed no numbers, so a set of 77 kg × 7 waits for Apply. */
const askSame = async (page: Page, after: string) => {
  const mock = await mockChat(page, [{ tools: [['log_sets', { sets: [{ load: 77, reps: 7 }] }]] }, { text: after }]);
  await openChat(page);
  await send(page, 'same as last time');
  await expect(page.getByRole('group', { name: /77 kg × 7/ })).toBeVisible();
  return mock;
};

test.describe('AI coach confirm card', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('numbers you did not type show on a card, and nothing is written until Apply', async ({ page }) => {
    await askSame(page, 'Logged.');
    const card = page.getByRole('group', { name: /77 kg × 7/ });
    await expect(card).toContainText('Needs your OK');
    await expect(card).toContainText("You didn't type these numbers");
    expect(await dayFile(page)).not.toContain('77');

    await card.getByRole('button', { name: 'Log it' }).click();
    await expect(page.getByRole('log').getByText('Logged.')).toBeVisible();
    await expect(page.getByRole('group')).toHaveCount(0);
    await expect(page.getByRole('log').getByRole('status')).toContainText('77 kg × 7');
    expect(await dayFile(page)).toContain('77');
  });

  test('Cancel tells the AI coach, leaves the Cancelled line and writes nothing', async ({ page }) => {
    const mock = await askSame(page, 'Okay, left it.');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByText('Okay, left it.')).toBeVisible();
    await expect(page.getByRole('log').getByRole('status')).toContainText('Cancelled, nothing changed');
    await expect(page.getByRole('textbox', { name: 'Message the AI coach' })).toBeFocused();
    await expect(page.getByRole('group')).toHaveCount(0);
    expect(await dayFile(page)).not.toContain('77');
    const requests = await mock.requests();
    const last = requests.at(-1)!.messages.at(-1)!;
    expect(JSON.stringify(last.content)).toContain('cancelled');
  });

  test('Apply and Cancel are 48 px high', async ({ page }) => {
    await askSame(page, 'Logged.');
    for (const name of ['Log it', 'Cancel']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
  });
});

// The delete card (#177).
const DELETE_EXERCISE = 'Underhand Lat Pulldown';
/** Log set 1 on Train, then ask the (mocked) AI coach to delete it; the card waits on the first reply. */
async function askToDelete(page: Page, after: string) {
  await page.getByRole('button', { name: 'Log set 1' }).click();
  await expect(page.getByRole('button', { name: 'Edit set 1' })).toBeVisible();
  const before = await actual(page);
  expect(before).toContain(DELETE_EXERCISE);
  await mockChat(page, [
    { tools: [['delete_set', { date: DAY, exercise: DELETE_EXERCISE, set: 1 }]] },
    { text: after },
  ]);
  await openChat(page);
  await send(page, 'Delete the last set');
  await expect(page.getByRole('group', { name: 'Delete set 1?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  return before;
}

test.describe('AI coach delete card', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('"Delete the last set" waits on a delete card; Delete removes the set and Undo brings it back', async ({
    page,
  }) => {
    const before = await askToDelete(page, 'Deleted it.');
    const card = page.getByRole('group', { name: 'Delete set 1?' });
    await expect(card).toContainText('Delete · needs your OK');
    await expect(card).toContainText(`${DELETE_EXERCISE}: `);
    expect(await actual(page)).toBe(before);

    await card.getByRole('button', { name: 'Delete' }).click();
    const log = page.getByRole('log');
    await expect(log.getByText('Deleted it.')).toBeVisible();
    await expect(page.getByRole('group')).toHaveCount(0);
    await expect(log.getByRole('status')).toContainText(/^Deleted /);
    expect(await actual(page)).not.toBe(before);
    expect(await actual(page)).not.toContain(DELETE_EXERCISE);

    await log.getByRole('button', { name: /^Undo/ }).click();
    await expect(log.getByText('Undone')).toBeVisible();
    expect(await actual(page)).toBe(before);
  });

  test('Cancel leaves the Cancelled line and changes nothing', async ({ page }) => {
    const before = await askToDelete(page, 'Left it.');
    await page.getByRole('button', { name: 'Cancel' }).click();
    const log = page.getByRole('log');
    await expect(log.getByText('Left it.')).toBeVisible();
    await expect(log.getByRole('status')).toContainText('Delete set 1? · Cancelled, nothing changed');
    await expect(page.getByRole('group')).toHaveCount(0);
    expect(await actual(page)).toBe(before);
  });

  test('Delete and Cancel are 48 px high', async ({ page }) => {
    await askToDelete(page, 'Deleted it.');
    for (const name of ['Delete', 'Cancel']) {
      const box = await page.getByRole('group', { name: 'Delete set 1?' }).getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
  });

  test('a set that changed while the card was open is not deleted: the card refreshes, and the next Delete applies', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await askToDelete(page, 'Deleted it.');
    // The log moves on behind the card: from 1440 px the chat is a panel beside Train, which stays editable.
    const main = page.getByRole('main');
    await main.getByRole('button', { name: 'Edit set 1' }).click();
    await main.getByLabel('Reps', { exact: true }).fill('12');
    await main.getByRole('button', { name: 'Update set 1' }).click();
    const moved = await actual(page);
    expect(moved).toContain('x12');
    const card = page.getByRole('group', { name: 'Delete set 1?' });
    await card.getByRole('button', { name: 'Delete' }).click();
    await expect(card).toContainText('This changed since the card was shown');
    await expect(card).toContainText('62.5 kg × 12');
    expect(await actual(page)).toBe(moved);

    await card.getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('log').getByText('Deleted it.')).toBeVisible();
    expect(await actual(page)).not.toContain(DELETE_EXERCISE);
  });
});

// The split card (#178).
/** The browser demo's program.md, as the app wrote it. */
const programMd = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return Object.entries(files).find(([k]) => k.endsWith('/program.md'))?.[1] ?? '';
  });

const splitLift = (exercise: string) => ({ exercise, sets: 3, reps: { min: 8, max: 12 }, load: 40 });
const sixSessions = Array.from({ length: 6 }, (_, i) => ({
  name: `Day ${i + 1}`,
  exercises: ['Barbell Bench Press', 'Barbell Row', 'Cable Curl'].map(splitLift),
}));
const SIX_DAY_SPLIT = {
  name: 'Six day grind',
  rotation: sixSessions.map(s => s.name),
  sessions: sixSessions,
};

test.describe('AI coach split card', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('a proposal shows every session and the rotation, and writes nothing until Apply', async ({ page }) => {
    await mockChat(page, [{ tools: [['create_split', SIX_DAY_SPLIT]] }, { text: 'Started.' }]);
    await openChat(page);
    const before = await programMd(page);
    await send(page, 'build me a six day split');
    const card = page.getByRole('group', { name: 'Start the split “Six day grind”?' });
    await expect(card).toContainText('Needs your OK');
    await expect(card).toContainText('6 sessions');
    await expect(card).toContainText('Rotation: Day 1 → Day 2');
    expect(await programMd(page)).toBe(before);

    await card.getByRole('button', { name: 'Start this split' }).click();
    await expect(page.getByRole('log').getByText('Started.')).toBeVisible();
    await expect(page.getByRole('group')).toHaveCount(0);
    const line = page.getByRole('log').getByRole('status');
    await expect(line).toContainText('Started the split Six day grind');
    expect(await programMd(page)).toContain('Six day grind');

    await line.getByRole('button', { name: 'Open in plan editor' }).click();
    await expect(page).toHaveURL(/#\/splits$/);
    await expect(page.getByRole('region', { name: 'Split', exact: true })).toContainText('Six day grind');
  });

  test('Cancel writes nothing and the next reply sees the cancel', async ({ page }) => {
    const mock = await mockChat(page, [{ tools: [['create_split', SIX_DAY_SPLIT]] }, { text: 'Okay, left it.' }]);
    await openChat(page);
    const before = await programMd(page);
    await send(page, 'build me a six day split');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByText('Okay, left it.')).toBeVisible();
    await expect(page.getByRole('log').getByRole('status')).toContainText('Cancelled, nothing changed');
    expect(await programMd(page)).toBe(before);
    const last = (await mock.requests()).at(-1)!.messages.at(-1)!;
    expect(JSON.stringify(last.content)).toContain('cancelled');
  });

  test('six sessions scroll inside the card at 360 px and keep both buttons in view', async ({ page }) => {
    await mockChat(page, [{ tools: [['create_split', SIX_DAY_SPLIT]] }]);
    await openChat(page);
    await send(page, 'build me a six day split');
    const list = page.getByRole('region', { name: 'Sessions' });
    await expect(list).toBeVisible();
    const scrolls = await list.evaluate(el => el.scrollHeight > el.clientHeight);
    expect(scrolls).toBe(true);
    const apply = (await page.getByRole('button', { name: 'Start this split' }).boundingBox())!;
    expect(apply.y + apply.height).toBeLessThanOrEqual(740);
    expect(apply.height).toBeGreaterThanOrEqual(48);
    const card = (await page.getByRole('group').boundingBox())!;
    expect(card.width).toBeLessThanOrEqual(360);
  });
});

test.describe('AI coach answer links', { tag: '@chat' }, () => {
  const ANSWER = 'You benched 80 for 8 that day. [Open Wed 16 Dec](#/results/2026-12-16)';

  test('on a phone a link closes the sheet and opens that day', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
    await mockChat(page, [{ text: ANSWER }]);
    await openChat(page);
    await send(page, 'what did I bench on Wednesday');
    await page.getByRole('log').getByRole('button', { name: 'Open Wed 16 Dec' }).click();
    await expect(page).toHaveURL(/#\/history\/2026-12-16$/);
    await expect(page.getByRole('dialog', { name: 'AI coach' })).toBeHidden();
  });

  test('at 820 px the panel stays open', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 900 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
    await mockChat(page, [{ text: ANSWER }]);
    await openChat(page);
    await send(page, 'what did I bench on Wednesday');
    await page.getByRole('log').getByRole('button', { name: 'Open Wed 16 Dec' }).click();
    await expect(page).toHaveURL(/#\/history\/2026-12-16$/);
    await expect(page.getByRole('log')).toBeVisible();
  });

  test('a long label wraps inside the sheet at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const label = 'Open the Wednesday session where the bench press went really well and the log notes ran long';
    await mockChat(page, [{ text: `Here. [${label}](#/results/2026-12-16)` }]);
    await openChat(page);
    await send(page, 'where');
    const button = page.getByRole('log').getByRole('button', { name: `${label}, opens a screen` });
    await expect(button).toBeVisible();
    const box = (await button.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(box.height).toBeGreaterThan(48);
  });

  test('an external link shows only its label', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await mockChat(page, [{ text: 'See [this page](https://example.com).' }]);
    await openChat(page);
    await send(page, 'link me');
    await expect(page.getByRole('log').getByText('See this page.')).toBeVisible();
    await expect(page.getByRole('log').getByRole('link')).toHaveCount(0);
    await expect(page.getByRole('log').getByRole('button', { name: 'this page' })).toHaveCount(0);
  });
});

// The session diff card and the rotation card (#179).
/** The active split's program.md as written to the browser demo's files. */
const programFile = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return Object.entries(files).find(([k]) => k.endsWith('/program.md'))?.[1] ?? '';
  });

/** Pull A with its first exercise at 3 sets instead of 2 (RPE and notes repeated, so they stay). */
const SESSION_EDIT = {
  session: 'Pull A',
  name: 'Pull A',
  exercises: [
    {
      exercise: 'Underhand Lat Pulldown',
      sets: 3,
      reps: { min: 6, max: 10 },
      rpe: '10',
      notes: 'Set 3 after 30 s rest',
    },
    { exercise: 'Cable Curl', sets: 3, reps: { min: 8, max: 10 }, rpe: '9', notes: 'Flat bar' },
  ],
};

test.describe('AI coach session and rotation cards', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  const askFor = async (page: Page, tool: string, input: object, after: string) => {
    await mockChat(page, [{ tools: [[tool, input]] }, { text: after }]);
    await openChat(page);
    await send(page, 'Change my split');
  };

  test('a session edit shows its − and + lines, writes nothing until Apply, and Undo reverts it', async ({ page }) => {
    await askFor(page, 'upsert_session', SESSION_EDIT, 'Changed it.');
    const card = page.getByRole('group', { name: 'Change Pull A?' });
    await expect(card).toContainText('Needs your OK');
    await expect(card.getByRole('listitem')).toHaveText([
      '−Cable Curl · 2 x 8–10 · RPE 9 · Flat bar',
      '+Cable Curl · 3 x 8–10 · RPE 9 · Flat bar',
    ]);
    // The browser demo saves its files on the first write, so until Apply there is no changed file to find.
    expect(await programFile(page)).not.toContain('3 x 8–10');

    await card.getByRole('button', { name: 'Apply' }).click();
    const log = page.getByRole('log');
    await expect(log.getByText('Changed it.')).toBeVisible();
    await expect(log.getByRole('status')).toContainText('Changed Pull A');
    expect(await programFile(page)).toContain('3 x 8–10');

    await log.getByRole('button', { name: /^Undo/ }).click();
    await expect(log.getByText('Undone')).toBeVisible();
    expect(await programFile(page)).not.toContain('3 x 8–10');
    expect(await programFile(page)).toContain('2 x 8–10');
  });

  test('a rotation change shows the order before and after, and Cancel changes nothing', async ({ page }) => {
    await askFor(page, 'set_rotation', { sessions: ['Push A', 'Pull A'] }, 'Left it.');
    const card = page.getByRole('group', { name: 'Change the rotation?' });
    await expect(card.getByRole('listitem')).toHaveText(['−Pull A → Push A', '+Push A → Pull A']);
    await expect(card).toContainText(/Next up (stays|changes from)/);
    await card.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByRole('status')).toContainText('Cancelled, nothing changed');
    expect(await programFile(page)).not.toContain('rotation: Push A → Pull A');
  });

  test('a split that changed behind the card is not overwritten: the card refreshes, and the next Apply writes', async ({
    page,
  }) => {
    // From 1440 px the chat is a panel beside the screen, which stays editable.
    await page.setViewportSize({ width: 1440, height: 900 });
    await askFor(page, 'set_rotation', { sessions: ['Push A', 'Pull A'] }, 'Changed it.');
    const card = page.getByRole('group', { name: 'Change the rotation?' });
    await expect(card.getByRole('listitem').first()).toHaveText('−Pull A → Push A');
    // The rotation moves on behind the card: Push A is added at the end in the plan editor.
    await page.goto('/#/splits');
    const main = page.getByRole('main');
    await main.getByRole('link', { name: 'Edit split' }).click();
    await main.getByLabel('Add a session to the rotation').selectOption('Push A');
    await main.getByRole('button', { name: 'Save split' }).click();
    const moved = await programFile(page);
    expect(moved).toContain('Pull A → Push A → Push A');

    await card.getByRole('button', { name: 'Apply' }).click();
    await expect(card).toContainText('This changed since the card was shown');
    await expect(card.getByRole('listitem').first()).toHaveText('−Pull A → Push A → Push A');
    expect(await programFile(page)).toBe(moved);

    await card.getByRole('button', { name: 'Apply' }).click();
    await expect(page.getByRole('log').getByText('Changed it.')).toBeVisible();
    expect(await programFile(page)).toContain('rotation: Push A → Pull A');
  });

  test('Apply and Cancel are 48 px high', async ({ page }) => {
    await askFor(page, 'set_rotation', { sessions: ['Push A', 'Pull A'] }, 'Done.');
    for (const name of ['Apply', 'Cancel']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
  });
});

// The batch card (#180): writes past the 20 a message may make wait on one card.
test.describe('AI coach batch card', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  const WRITES = 32;
  const askForMany = async (page: Page) => {
    const set = ['log_sets', { exercise: 'Cable Curl', sets: [{ load: 80, reps: 8 }] }] as [string, unknown];
    await mockChat(page, [{ tools: Array.from({ length: WRITES }, () => set) }, { text: 'Done.' }]);
    await openChat(page);
    await send(page, 'Log 80 for 8, again and again');
    await expect(page.getByRole('group', { name: '12 more changes' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible();
  };
  const written = async (page: Page) => ((await dayFile(page)).match(/80x8/g) ?? []).length;

  test('20 writes apply with their lines, the rest wait on one card, and Apply writes them as one action with one Undo', async ({
    page,
  }) => {
    await askForMany(page);
    const log = page.getByRole('log');
    await expect(log.getByRole('status')).toHaveCount(20);
    const card = page.getByRole('group', { name: '12 more changes' });
    await expect(card).toContainText('Needs your OK');
    await expect(card.getByRole('listitem')).toHaveCount(12);
    await expect(page.getByRole('alert')).toHaveCount(0);
    const before = await written(page);
    expect(before).toBe(20);

    await card.getByRole('button', { name: 'Apply' }).click();
    await expect(log.getByText('Done.')).toBeVisible();
    await expect(log.getByRole('status').filter({ hasText: '12 changes applied' })).toBeVisible();
    expect(await written(page)).toBe(WRITES);

    await log.getByRole('button', { name: 'Undo 12 changes' }).click();
    await expect(log.getByText('Undone')).toBeVisible();
    expect(await written(page)).toBe(20);
  });

  test('Cancel writes none of the rest', async ({ page }) => {
    await askForMany(page);
    await page.getByRole('group', { name: '12 more changes' }).getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByText('Done.')).toBeVisible();
    await expect(
      page.getByRole('log').getByRole('status').filter({ hasText: 'Cancelled, nothing changed' }),
    ).toBeVisible();
    expect(await written(page)).toBe(20);
  });

  test('the list scrolls inside the card, so Apply and Cancel stay in view', async ({ page }) => {
    await askForMany(page);
    const list = page.getByRole('region', { name: 'More changes' });
    expect(await list.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    for (const name of ['Apply', 'Cancel']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
      expect(box!.y + box!.height).toBeLessThanOrEqual(740);
    }
  });
});
