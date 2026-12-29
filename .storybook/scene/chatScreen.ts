import { expect, userEvent, waitFor, within } from 'storybook/test';
import { chatStore } from '../../src/features/chat/useChatStore';

/** The whole page: the AI coach is a drawer, drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/** The AI coach's drawer, found by name. */
export const coach = async (canvasElement: HTMLElement) =>
  within(await page(canvasElement).findByRole('dialog', { name: 'AI coach' }));

/**
 * The drawer once the data folder and key are read: the composer, or Set up with no key. The app draws the drawer
 * anew when the folder arrives, so it is looked up again each try rather than held on to.
 */
async function readyCoach(canvasElement: HTMLElement) {
  return waitFor(
    async () => {
      const drawer = await coach(canvasElement);
      const ready =
        drawer.queryByRole('textbox', { name: 'Message the AI coach' }) ??
        drawer.queryByRole('button', { name: /^Set up/ });
      await expect(ready).not.toBeNull();
      return drawer;
    },
    { timeout: 10_000 },
  );
}

/** Type a message and send it. */
export async function send(canvasElement: HTMLElement, text: string): Promise<void> {
  const drawer = await coach(canvasElement);
  await userEvent.type(await drawer.findByRole('textbox', { name: 'Message the AI coach' }), text);
  await userEvent.click(drawer.getByRole('button', { name: 'Send' }));
}

const EMPTY_HEADING = 'What did you do, or what do you need?';

/** What the open drawer should show once the story's state is reached. */
export interface CoachState {
  /** A message to send first. Without one the drawer is only opened. */
  message?: string;
  /** Text (or pattern) that must be visible in the drawer. */
  text?: string | RegExp;
  /** A card (a group) that must be visible, found by name. */
  card?: string | RegExp;
  /** A button that must be visible, the last one of that name. */
  button?: string | RegExp;
  /** Wait this long for the text or card, for an error the client retries before it gives up. */
  timeout?: number;
}

/**
 * For a coach story's `play`: open the AI coach's drawer (no button: the app has it in the title bar), send one message if the state needs one, and wait for
 * what the state shows. It is one tap and one message, not a journey; the `await`s live here because Code rule 5 keeps
 * them out of `src` files.
 */
export function coachPlay(state: CoachState = {}) {
  return async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
    chatStore.getState().open();
    const drawer = await readyCoach(canvasElement);
    if (!state.message) return;
    await send(canvasElement, state.message);
    const options = state.timeout ? { timeout: state.timeout } : undefined;
    if (state.text) await expect(await drawer.findByText(state.text, undefined, options)).toBeVisible();
    if (state.card) await expect(await drawer.findByRole('group', { name: state.card }, options)).toBeVisible();
    if (state.button)
      await waitFor(() => expect(drawer.getAllByRole('button', { name: state.button! }).at(-1)).toBeVisible());
  };
}

/** For the empty chat: the drawer is open and says what to do (it fades in, so wait for it). */
export async function seeEmptyChat({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  await coachPlay()({ canvasElement });
  const drawer = await coach(canvasElement);
  await waitFor(async () => expect(await drawer.findByRole('heading', { name: EMPTY_HEADING })).toBeVisible());
}
