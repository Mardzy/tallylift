import { expect, userEvent, waitFor } from 'storybook/test';
import { flowContext } from './steps';

/**
 * For a screen story's `play`: open the first logged set for editing, so the story shows the screen at that state.
 * It is one tap, not a journey; the `await`s live here because Code rule 5 keeps them out of `src` files.
 */
export async function openSetEditor({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = flowContext(canvasElement);
  await userEvent.click(await canvas.findByRole('button', { name: 'Edit set 1' }));
  await waitFor(() => expect(canvas.getByText('Editing set 1')).toBeVisible());
}
