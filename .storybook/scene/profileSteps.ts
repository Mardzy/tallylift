import { expect, userEvent } from 'storybook/test';
import { sceneContext } from './steps';

/** For `play` on the Edit profile form: a date of birth that is not real, then Save, so the form shows its message. */
export async function refuseBadBirthDate({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = sceneContext(canvasElement);
  const dob = await canvas.findByLabelText('Date of birth', { selector: 'input[type="text"]' });
  await userEvent.type(dob, '31/02/1990');
  await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
  await expect(await canvas.findByRole('alert')).toHaveTextContent('real date');
}

/** For `play` on the Bodyweight form: a weight that is too low, then Save, so the form shows its message. */
export async function refuseLowWeight({ canvasElement }: { canvasElement: HTMLElement }): Promise<void> {
  const { canvas } = sceneContext(canvasElement);
  await userEvent.type(await canvas.findByLabelText('Weight (kg)'), '5');
  await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
  await expect(await canvas.findByRole('alert')).toHaveTextContent('Weight is too low');
}
