import { expect, userEvent, waitFor } from 'storybook/test';
import { coach, send } from './chat.steps';
import { flowContext } from './steps';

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
 * For a coach story's `play`: open the AI coach from its button, send one message if the state needs one, and wait for
 * what the state shows. It is one tap and one message, not a journey; the `await`s live here because Code rule 5 keeps
 * them out of `src` files.
 */
export function coachPlay(state: CoachState = {}) {
  return async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
    const { canvas } = flowContext(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'AI coach' }));
    const drawer = await coach(canvasElement);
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
