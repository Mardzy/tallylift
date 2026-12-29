import { expect, userEvent, waitFor, within } from 'storybook/test';
import { sceneContext } from './steps';

/**
 * For a screen story's `play`: open the first logged set for editing, so the story shows the screen at that state.
 * It is one tap, not a journey; the `await`s live here because Code rule 5 keeps them out of `src` files.
 */
export async function openSetEditor({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = sceneContext(canvasElement);
  await userEvent.click(await canvas.findByRole('button', { name: /Edit set 1$/ }));
  await waitFor(() => expect(canvas.getByText('Editing set 1')).toBeVisible());
}

/** The whole page: dialogs are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/**
 * For a screen story's `play`: tap the named button and wait for the dialog it opens, so the story shows the screen at
 * that state. One tap, not a journey; the `await`s live here because Code rule 5 keeps them out of `src` files.
 */
export const openDialogFrom =
  (button: string, title: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
    const { canvas } = sceneContext(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: button }));
    await waitFor(() => expect(page(canvasElement).getByRole('heading', { name: title })).toBeVisible()); // it fades in
  };
