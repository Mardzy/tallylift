import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { CannedReply } from '../../src/shared/testing/chatMock';
import type { Step } from './steps';

/** The whole page: the AI coach is a drawer, drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/** The AI coach's drawer, found by name. */
export const coach = async (canvasElement: HTMLElement) =>
  within(await page(canvasElement).findByRole('dialog', { name: 'AI coach' }));

/** Type a message and send it. */
export async function send(canvasElement: HTMLElement, text: string): Promise<void> {
  const drawer = await coach(canvasElement);
  await userEvent.type(await drawer.findByRole('textbox', { name: 'Message the AI coach' }), text);
  await userEvent.click(drawer.getByRole('button', { name: 'Send' }));
}

/** What the mocked Claude says, in order: one reply per request the steps below make. */
export const chatReplies: CannedReply[] = [
  { text: 'Your last Pull A was Tuesday 8 December, with five sets.' },
  { tools: [['log_sets', { sets: [{ load: 62.5, reps: 8 }] }]] },
  { text: 'Logged 62.5 kg for 8.' },
];

/**
 * The AI coach's flow on the sample data (Sam, 2026-12-11), as steps for `Flows/AI coach`: it opens from the button on
 * Results, answers a question, logs a set with Undo, and starts again. The replies are `chatReplies`. They live here,
 * not in `src`, because Code rule 5 keeps `await` out of `src` files that are not state hooks.
 */
export const chatSteps: Step[] = [
  {
    name: 'open the AI coach',
    run: async ({ canvas, canvasElement }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible());
      await userEvent.click(canvas.getByRole('button', { name: 'AI coach' }));
      const drawer = await coach(canvasElement);
      await waitFor(async () =>
        expect(await drawer.findByRole('heading', { name: 'What did you do, or what do you need?' })).toBeVisible(),
      ); // the drawer fades in
      await expect(drawer.getByRole('textbox', { name: 'Message the AI coach' })).toBeVisible();
    },
  },
  {
    name: 'ask a question',
    run: async ({ canvasElement }) => {
      await send(canvasElement, 'What was my last Pull A?');
      const drawer = await coach(canvasElement);
      await expect(await drawer.findByText('Your last Pull A was Tuesday 8 December, with five sets.')).toBeVisible();
    },
  },
  {
    name: 'log a set',
    run: async ({ canvasElement }) => {
      await send(canvasElement, '62.5 for 8');
      const drawer = await coach(canvasElement);
      await expect(await drawer.findByText('Logged 62.5 kg for 8.')).toBeVisible();
      await expect(await drawer.findByRole('button', { name: /^Undo .*62\.5 kg × 8$/ })).toBeVisible();
    },
  },
  {
    name: 'undo it',
    run: async ({ canvasElement }) => {
      const drawer = await coach(canvasElement);
      await userEvent.click(await drawer.findByRole('button', { name: /^Undo .*62\.5 kg × 8$/ }));
      await expect(await drawer.findByText('Undone')).toBeVisible();
      await expect(drawer.queryByRole('button', { name: /^Undo/ })).toBeNull();
    },
  },
  {
    name: 'start a new conversation',
    run: async ({ canvasElement }) => {
      const drawer = await coach(canvasElement);
      await userEvent.click(drawer.getAllByRole('button', { name: 'New conversation' })[0]!);
      await expect(await drawer.findByRole('heading', { name: 'What did you do, or what do you need?' })).toBeVisible();
    },
  },
];

/** The AI coach on a device with no key (`withChatMock([], { key: false })`), as steps for `Flows/AI coach setup`. */
export const chatSetupSteps: Step[] = [
  {
    name: 'see the pitch',
    run: async ({ canvas, canvasElement }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible());
      await userEvent.click(canvas.getByRole('button', { name: 'AI coach' }));
      const drawer = await coach(canvasElement);
      await waitFor(async () =>
        expect(await drawer.findByRole('heading', { name: 'Set up the AI coach' })).toBeVisible(),
      ); // the drawer fades in
      await expect(drawer.queryByRole('textbox')).toBeNull();
    },
  },
  {
    name: 'read about it',
    run: async ({ canvas, canvasElement }) => {
      const drawer = await coach(canvasElement);
      await userEvent.click(drawer.getByRole('button', { name: 'Set up the AI coach' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'What it does' })).toBeVisible());
      await expect(canvas.getByRole('heading', { name: 'Your own API key' })).toBeVisible();
    },
  },
  {
    name: 'open the key form',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Get started' }));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Add your API key' })).toBeVisible());
      await expect(canvas.getByLabelText('Anthropic API key')).toBeVisible();
      await expect(canvas.getByRole('button', { name: 'Check and save' })).toBeVisible();
    },
  },
];

/** One error, as steps for `Flows/AI coach errors`: ask, see the message. */
export const errorStep = (name: string, message: string | RegExp, button?: string): Step => ({
  name,
  run: async ({ canvas, canvasElement }) => {
    await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible());
    await userEvent.click(canvas.getByRole('button', { name: 'AI coach' }));
    await send(canvasElement, 'Bench 80 for 8');
    const drawer = await coach(canvasElement);
    // The client retries a busy or dropped request a few times, with a wait, before it gives up.
    await expect(await drawer.findByText(message, undefined, { timeout: 15_000 })).toBeVisible();
    if (button) await expect(drawer.getAllByRole('button', { name: button }).at(-1)).toBeVisible();
  },
});
