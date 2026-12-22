import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { expect, test, type Page } from '@playwright/test';

// The guard's history handling (src/shared/forms/historyGuard.ts) needs a real browser history, which jsdom doesn't
// have. This runs that very file on a bare page served at /guard-harness: real clicks, the real Back button.
// Silo: App shell and navigation. Run alone with `pnpm e2e --grep @shell`.
const source = stripTypeScriptTypes(readFileSync('src/shared/forms/historyGuard.ts', 'utf8'));
const harness = `<!doctype html><meta charset="utf-8"><title>guard</title>
<a href="#/today">today</a> <a href="#/profile">profile</a> <a href="#/edit">edit</a> <a href="#/history">history</a>
<script type="module">
${source}
const moves = [];
window.moves = moves;
window.block = () => { window.release = blockNavigation(move => moves.push(move)); };
window.api = { blockNavigation, navigateUnguarded, trackHistory };
trackHistory();
</script>`;

const hash = (page: Page) => page.evaluate(() => location.hash);
const moves = (page: Page) => page.evaluate(() => (window as unknown as { moves: unknown[] }).moves.length);

async function open(page: Page, start: string) {
  await page.route('**/guard-harness', route => route.fulfill({ contentType: 'text/html', body: harness }));
  await page.goto(`/guard-harness#/${start}`);
}

// A click returns before its hashchange arrives, so let that event pass before the form turns dirty.
const guard = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(done => setTimeout(done, 50));
    (window as unknown as { block: () => void }).block();
  });
// What Discard does: make the move, and the form (with its guard) goes away once the route changes.
const proceed = (page: Page) =>
  page
    .evaluate(() => {
      const w = window as unknown as { moves: { proceed: () => void }[]; release: () => void };
      w.moves.at(-1)!.proceed();
      setTimeout(() => {
        w.release();
        (window as unknown as { released: boolean }).released = true;
      }, 100);
    })
    .then(() => page.waitForFunction(() => (window as unknown as { released?: boolean }).released));

test.describe('Dirty-state guard in a real browser', { tag: '@shell' }, () => {
  test('a link away is undone, and Back after staying takes one press', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/edit');
    await page.goBack();
    await expect.poll(() => moves(page)).toBe(2); // Back is guarded too
    await expect.poll(() => hash(page)).toBe('#/edit');
    // Staying left no extra entry behind: with the form clean, one Back reaches the page before it.
    await page.evaluate(() => (window as unknown as { release: () => void }).release());
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
  });

  test('discarding after a link goes there, and Back then walks the real entries one by one', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await proceed(page);
    await expect.poll(() => hash(page)).toBe('#/history');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/edit');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
  });

  test('Back from a changed form is undone without losing the entry it came from', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'profile' }).click();
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.goBack();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/edit');
    await proceed(page);
    await expect.poll(() => hash(page)).toBe('#/profile');
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('#/today');
    await page.goForward();
    await expect.poll(() => hash(page)).toBe('#/profile');
  });

  test('leaving after a save needs no question, and the next form is guarded again', async ({ page }) => {
    await open(page, 'today');
    await page.getByRole('link', { name: 'edit' }).click();
    await guard(page);
    await page.evaluate(() =>
      (window as unknown as { api: { navigateUnguarded: (h: string) => void } }).api.navigateUnguarded('#/profile'),
    );
    await expect.poll(() => hash(page)).toBe('#/profile');
    expect(await moves(page)).toBe(0);
    await page.getByRole('link', { name: 'history' }).click();
    await expect.poll(() => moves(page)).toBe(1);
    await expect.poll(() => hash(page)).toBe('#/profile');
  });
});
