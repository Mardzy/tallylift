import { expect, test, type Page, type Route } from '@playwright/test';
import { appHooks, clearErrors, more } from './helpers';

// Silo: the AI coach. This file holds its settings part (#127) and its sheet and side panel (#168); the chat itself comes with #128.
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
    await expect(page.getByText(/never goes into your data folder or to GitHub/)).toBeVisible();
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
    ).toEqual(['tallylift.coach']);
  });
});

// The sheet and side panel (#168). There is no button yet (#130), so each test opens it through its store, as the button will.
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
    await expect(page.getByRole('heading', { name: 'AI coach' })).toBeVisible();
    const close = (await page.getByRole('button', { name: 'Close' }).boundingBox())!;
    expect(close.width).toBeGreaterThanOrEqual(48);
    expect(close.height).toBeGreaterThanOrEqual(48);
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
    const title = (await page.getByRole('heading', { name: 'AI coach' }).boundingBox())!;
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
