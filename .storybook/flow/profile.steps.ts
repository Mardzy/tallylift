import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

/**
 * The Profile flow on the sample data (Sam, who has no profile yet), as steps for `Flows/Profile`. They live here, not
 * in `src`, because Code rule 5 keeps `await` out of `src` files that are not state hooks. The flow opens on
 * `#/profile` with the clock frozen at 11 December 2026, so a new entry's date starts as that day.
 */
export const profileSteps: Step[] = [
  {
    name: 'see the profile',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible());
      await expect(await canvas.findByRole('region', { name: 'About you' })).toBeVisible();
      await expect(canvas.getByRole('region', { name: 'Bodyweight' })).toHaveTextContent('No entries yet.');
      await expect(canvas.getByRole('region', { name: 'Measurements' })).toHaveTextContent('No entries yet.');
      await expect(canvas.getByRole('link', { name: 'Edit profile' })).toBeVisible();
    },
  },
  {
    name: 'fix a date of birth',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Edit profile' }));
      const dob = await canvas.findByLabelText('Date of birth', { selector: 'input[type="text"]' });
      await userEvent.type(dob, '31/02/1990');
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      await expect(await canvas.findByRole('alert')).toHaveTextContent('real date');
      await userEvent.clear(dob);
      await userEvent.type(dob, '01/01/2090');
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('future'));
    },
  },
  {
    name: 'edit the profile',
    run: async ({ canvas }) => {
      const dob = canvas.getByLabelText('Date of birth', { selector: 'input[type="text"]' });
      await userEvent.clear(dob);
      await userEvent.type(dob, '15/06/1990');
      await expect(await canvas.findByText(/^Age: \d+$/)).toBeVisible();
      await userEvent.type(canvas.getByLabelText(/^Height/), '180');
      await userEvent.type(canvas.getByLabelText(/^Goals/), 'Pull-up x 10{enter}Bench 100 kg');
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      const about = await canvas.findByRole('region', { name: 'About you' });
      await expect(about).toHaveTextContent('180 cm');
      await expect(about).toHaveTextContent('15/06/1990');
      await expect(about).toHaveTextContent('Bench 100 kg');
    },
  },
  {
    name: 'add bodyweight',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Add bodyweight' }));
      const weight = await canvas.findByLabelText('Weight (kg)');
      await userEvent.type(weight, '5');
      await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
      await expect(await canvas.findByRole('alert')).toHaveTextContent('Weight is too low');
      await userEvent.clear(weight);
      await userEvent.type(weight, '80');
      await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
      const bodyweight = await canvas.findByRole('region', { name: 'Bodyweight' });
      await expect(bodyweight).toHaveTextContent("Dec. 11 '26");
      await expect(bodyweight).toHaveTextContent('80 kg');
    },
  },
  {
    name: 'edit a bodyweight entry',
    run: async ({ canvas }) => {
      const bodyweight = canvas.getByRole('region', { name: 'Bodyweight' });
      await userEvent.click(within(bodyweight).getByRole('link', { name: "Edit Dec. 11 '26" }));
      const weight = await canvas.findByLabelText('Weight (kg)');
      await expect(weight).toHaveValue('80');
      await userEvent.clear(weight);
      await userEvent.type(weight, '79.5');
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Bodyweight' })).toHaveTextContent('79.5 kg'));
    },
  },
  {
    name: 'add measurements',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Add measurements' }));
      await expect(await canvas.findByText(/^All fields are optional/)).toBeVisible();
      await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
      await expect(await canvas.findByText('Enter at least one measurement')).toBeVisible();
      await userEvent.type(canvas.getByLabelText('Waist (cm)'), '84');
      await userEvent.type(canvas.getByLabelText('Chest (cm)'), '102');
      await userEvent.click(canvas.getByRole('button', { name: 'Add entry' }));
      const measurements = await canvas.findByRole('region', { name: 'Measurements' });
      await expect(measurements).toHaveTextContent('Waist 84 cm');
      await expect(measurements).toHaveTextContent('Chest 102 cm');
    },
  },
  {
    name: 'delete an entry and undo',
    run: async ({ canvas, canvasElement }) => {
      const bodyweight = canvas.getByRole('region', { name: 'Bodyweight' });
      await userEvent.click(within(bodyweight).getByRole('button', { name: "Delete Dec. 11 '26" }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText("Delete Dec. 11 '26?")).toBeVisible()); // it fades in
      await userEvent.click(dialog.getByRole('button', { name: 'Delete' }));
      await waitFor(() => expect(bodyweight).not.toHaveTextContent("Dec. 11 '26"));
      await userEvent.click(await page(canvasElement).findByRole('button', { name: 'Undo' }));
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Bodyweight' })).toHaveTextContent("Dec. 11 '26"));
    },
  },
];
