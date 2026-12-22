import { expect, test, type Page } from '@playwright/test';
import { mockChat } from './chat-mock';
import { appHooks } from './helpers';

// Silo: the AI coach's confirm card (#176). Run alone with `pnpm e2e --grep @chat`. api.anthropic.com is mocked.
appHooks();

const DAY = '2026-12-11';
const openChat = (page: Page) =>
  page.evaluate(async () =>
    (await import(/* @vite-ignore */ '/src/features/chat/useChatStore' + '.ts')).chatStore.getState().open(),
  );
const send = async (page: Page, text: string) => {
  await page.getByRole('textbox', { name: 'Message the AI coach' }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
};
/** The sample session's day file, as written to the browser demo's files. */
const dayFile = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return Object.entries(files).find(([k]) => k.endsWith('/log/2026-12-11.md'))?.[1] ?? '';
  });

/** "same as last time" typed no numbers, so a set of 77 kg × 7 waits for Apply. */
const ask = async (page: Page, after: string) => {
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
    await ask(page, 'Logged.');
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
    const mock = await ask(page, 'Okay, left it.');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByText('Okay, left it.')).toBeVisible();
    await expect(page.getByRole('log').getByRole('status')).toContainText('Cancelled, nothing changed');
    await expect(page.getByRole('group')).toHaveCount(0);
    expect(await dayFile(page)).not.toContain('77');
    const requests = await mock.requests();
    const last = requests.at(-1)!.messages.at(-1)!;
    expect(JSON.stringify(last.content)).toContain('cancelled');
  });

  test('Apply and Cancel are 48 px high', async ({ page }) => {
    await ask(page, 'Logged.');
    for (const name of ['Log it', 'Cancel']) {
      const box = await page.getByRole('button', { name }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
  });
});
