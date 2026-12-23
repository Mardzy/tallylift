import { expect, test, type Page } from '@playwright/test';
import { mockChat } from './chat-mock';
import { appHooks } from './helpers';

// Silo: the AI coach's split card (#178). Run alone with `pnpm e2e --grep @chat`. api.anthropic.com is always mocked.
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

/** The browser demo's program.md, as the app wrote it. */
const program = (page: Page) =>
  page.evaluate(() => {
    const files = JSON.parse(localStorage.getItem('tallylift.demoFiles') ?? '{}') as Record<string, string>;
    return Object.entries(files).find(([k]) => k.endsWith('/program.md'))?.[1] ?? '';
  });

const lift = (exercise: string) => ({ exercise, sets: 3, reps: { min: 8, max: 12 }, load: 40 });
const six = Array.from({ length: 6 }, (_, i) => ({
  name: `Day ${i + 1}`,
  exercises: ['Barbell Bench Press', 'Barbell Row', 'Cable Curl'].map(lift),
}));
const SPLIT = {
  name: 'Six day grind',
  rotation: six.map(s => s.name),
  sessions: six,
};

test.describe('AI coach split card', { tag: '@chat' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.setFixedTime(new Date(`${DAY}T18:00:00`));
  });

  test('a proposal shows every session and the rotation, and writes nothing until Apply', async ({ page }) => {
    await mockChat(page, [{ tools: [['create_split', SPLIT]] }, { text: 'Started.' }]);
    await openChat(page);
    const before = await program(page);
    await send(page, 'build me a six day split');
    const card = page.getByRole('group', { name: 'Start the split “Six day grind”?' });
    await expect(card).toContainText('Needs your OK');
    await expect(card).toContainText('6 sessions');
    await expect(card).toContainText('Rotation: Day 1 → Day 2');
    expect(await program(page)).toBe(before);

    await card.getByRole('button', { name: 'Start this split' }).click();
    await expect(page.getByRole('log').getByText('Started.')).toBeVisible();
    await expect(page.getByRole('group')).toHaveCount(0);
    const line = page.getByRole('log').getByRole('status');
    await expect(line).toContainText('Started the split Six day grind');
    expect(await program(page)).toContain('Six day grind');

    await line.getByRole('button', { name: 'Open in plan editor' }).click();
    await expect(page).toHaveURL(/#\/splits$/);
    await expect(page.getByRole('region', { name: 'Split', exact: true })).toContainText('Six day grind');
  });

  test('Cancel writes nothing and the next reply sees the cancel', async ({ page }) => {
    const mock = await mockChat(page, [{ tools: [['create_split', SPLIT]] }, { text: 'Okay, left it.' }]);
    await openChat(page);
    const before = await program(page);
    await send(page, 'build me a six day split');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('log').getByText('Okay, left it.')).toBeVisible();
    await expect(page.getByRole('log').getByRole('status')).toContainText('Cancelled, nothing changed');
    expect(await program(page)).toBe(before);
    const last = (await mock.requests()).at(-1)!.messages.at(-1)!;
    expect(JSON.stringify(last.content)).toContain('cancelled');
  });

  test('six sessions scroll inside the card at 360 px and keep both buttons in view', async ({ page }) => {
    await mockChat(page, [{ tools: [['create_split', SPLIT]] }]);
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
