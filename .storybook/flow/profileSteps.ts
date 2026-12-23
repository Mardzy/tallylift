import { expect, userEvent, waitFor, within } from 'storybook/test';
import { flowContext } from './steps';

/** The whole page: dialogs are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/**
 * For a screen story's `play`: tap the named button and wait for the dialog it opens, so the story shows the screen at
 * that state. One tap, not a journey; the `await`s live here because Code rule 5 keeps them out of `src` files.
 */
export const openDialogFrom =
  (button: string, title: string) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> => {
    const { canvas } = flowContext(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: button }));
    await waitFor(() => expect(page(canvasElement).getByText(title)).toBeVisible()); // it fades in
  };

/** For `play` on the Edit profile form: a date of birth that is not real, then Save, so the form shows its message. */
export async function refuseBadBirthDate({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = flowContext(canvasElement);
  const dob = await canvas.findByLabelText('Date of birth', { selector: 'input[type="text"]' });
  await userEvent.type(dob, '31/02/1990');
  await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
  await expect(await canvas.findByRole('alert')).toHaveTextContent('real date');
}

/** For `play` on the Bodyweight form: a weight that is too low, then Save, so the form shows its message. */
export async function refuseLowWeight({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = flowContext(canvasElement);
  await userEvent.type(await canvas.findByLabelText('Weight (kg)'), '5');
  await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
  await expect(await canvas.findByRole('alert')).toBeVisible();
}
