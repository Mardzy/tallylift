import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
/**
 * The Splits flow on the sample data (Sam), as steps for `Flows/Splits`. They live here, not in `src`, because Code
 * rule 5 keeps `await` out of `src` files that are not state hooks. The flow opens on `#/splits` at the Storybook
 * viewport (1280 px), where the list and the open session sit side by side.
 */
export const splitsSteps: Step[] = [
  {
    name: 'see the splits',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Split' })).toBeVisible());
      await expect(canvas.getByRole('heading', { name: 'Splits' })).toBeVisible();
      await expect(canvas.getByText('Pull A → Push A')).toBeVisible();
      await expect(canvas.getByRole('link', { name: /^Pull A/ })).toBeVisible();
      await expect(canvas.getByRole('link', { name: /^Push A/ })).toBeVisible();
    },
  },
  {
    name: 'open a session',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: /^Pull A/ }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
      await expect(await canvas.findByText('Underhand Lat Pulldown')).toBeVisible();
      await expect(canvas.getByRole('link', { name: 'Edit Cable Curl' })).toBeVisible();
    },
  },
  {
    name: 'edit an exercise',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Edit Cable Curl' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Edit exercise' })).toBeVisible());
      const sets = await canvas.findByLabelText('Sets x reps');
      await expect(sets).toHaveValue('2 x 8–10');
      await userEvent.clear(sets);
      await userEvent.type(sets, '3 x 8–10');
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
      await expect(await page(canvasElement).findByText('Exercise saved')).toBeVisible();
      await expect(await canvas.findByText(/^3 x 8–10/)).toBeVisible();
    },
  },
  {
    name: 'add an exercise',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Add exercise' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Add exercise' })).toBeVisible());
      await userEvent.click(await canvas.findByRole('combobox', { name: 'Exercise' }));
      await userEvent.click(await page(canvasElement).findByRole('option', { name: 'Underhand Lat Pulldown' }));
      await userEvent.type(await canvas.findByLabelText('Sets x reps'), '2 x 10–12');
      await userEvent.click(canvas.getByRole('button', { name: 'Add exercise' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
      // The sample's library holds two exercises, so the new one repeats Pull A's first: it is listed twice.
      await waitFor(() => expect(canvas.getAllByText('Underhand Lat Pulldown')).toHaveLength(2));
      await expect(await canvas.findByText(/^2 x 10–12/)).toBeVisible();
    },
  },
  {
    name: 'edit the rotation',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Edit split' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Edit split' })).toBeVisible());
      await expect(await canvas.findByText('Position 2')).toBeVisible();
      // A session may come up more than once in the rotation, so adding Push A again makes Pull A → Push A → Push A.
      await userEvent.selectOptions(canvas.getByLabelText('Add a session to the rotation'), 'Push A');
      await expect(await canvas.findByText('Position 3')).toBeVisible();
      await userEvent.click(canvas.getByRole('button', { name: 'Save split' }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Splits' })).toBeVisible());
      await expect(await canvas.findByText('Pull A → Push A → Push A')).toBeVisible();
    },
  },
  {
    name: 'pause the split',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Pause this split' }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText('Pause this split?')).toBeVisible()); // it fades in
      await userEvent.click(dialog.getByRole('button', { name: 'Pause split' }));
      await expect(await canvas.findByRole('button', { name: 'Resume this split' })).toBeVisible();
      await expect(canvas.getByText('No active split')).toBeVisible();
    },
  },
  {
    name: 'resume the split',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Resume this split' }));
      await expect(await canvas.findByRole('button', { name: 'Pause this split' })).toBeVisible();
      await expect(canvas.getByText('Active split')).toBeVisible();
    },
  },
];
