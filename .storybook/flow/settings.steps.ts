import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
const html = (canvasElement: HTMLElement) => canvasElement.ownerDocument.documentElement;

/**
 * The Settings flow on the sample data (Sam), as steps for `Flows/Settings`. They live here, not in `src`, because
 * Code rule 5 keeps `await` out of `src` files that are not state hooks. The flow opens on `#/more/settings` with the
 * clock frozen at 11 December 2026. It changes the theme, hand and units, and ends by leaving the sample data.
 */
export const settingsSteps: Step[] = [
  {
    name: 'see the settings',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible());
      // The radios and the switch are inputs under a styled label, so they are present, not "visible" to the matcher.
      await expect(await canvas.findByRole('radiogroup', { name: 'Theme' })).toBeInTheDocument();
      await expect(canvas.getByRole('radiogroup', { name: 'Units' })).toBeInTheDocument();
      await expect(canvas.getByRole('switch', { name: 'Left-handed mode' })).toBeInTheDocument();
      await expect(canvas.getByRole('button', { name: 'Reset sample data' })).toBeVisible();
      await expect(canvas.getByRole('button', { name: 'Stop using sample data' })).toBeVisible();
      await expect(canvas.queryByRole('button', { name: 'Change data folder' })).toBeNull(); // the sample has no folder
    },
  },
  {
    name: 'change the theme',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Dark' }));
      await waitFor(() => expect(html(canvasElement)).toHaveAttribute('data-theme', 'dark'));
      await expect(canvas.getByRole('radio', { name: 'Dark' })).toBeChecked();
      await userEvent.click(canvas.getByRole('radio', { name: 'Light' }));
      await waitFor(() => expect(html(canvasElement)).toHaveAttribute('data-theme', 'light'));
    },
  },
  {
    name: 'turn on left-handed mode',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('switch', { name: 'Left-handed mode' }));
      await waitFor(() => expect(html(canvasElement)).toHaveAttribute('data-hand', 'left'));
      await expect(canvas.getByRole('switch', { name: 'Left-handed mode' })).toBeChecked();
      await userEvent.click(canvas.getByRole('switch', { name: 'Left-handed mode' }));
      await waitFor(() => expect(html(canvasElement)).not.toHaveAttribute('data-hand', 'left'));
    },
  },
  {
    name: 'switch to imperial units',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('radio', { name: 'Imperial (lb, in)' }));
      await expect(canvas.getByRole('radio', { name: 'Imperial (lb, in)' })).toBeChecked();
      await expect(canvas.getByRole('radio', { name: 'Metric (kg, cm)' })).not.toBeChecked();
    },
  },
  {
    name: 'enter a height in feet and inches',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Profile' }));
      await userEvent.click(await canvas.findByRole('link', { name: 'Edit profile' }));
      const height = await canvas.findByLabelText('Height (ft and in)');
      await userEvent.type(height, `5'10`);
      await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
      await expect(await canvas.findByRole('region', { name: 'About you' })).toHaveTextContent(`5'10"`);
    },
  },
  {
    name: 'export my data',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(within(canvasElement).getByRole('link', { name: 'Settings' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Export my data' }));
      const toast = await page(canvasElement).findByText('Saved tallylift-2026-12-11.zip');
      await waitFor(() => expect(toast).toBeVisible()); // it fades in
    },
  },
  {
    name: 'reset the sample data',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Reset sample data' }));
      const cancelDialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(cancelDialog.getByText('Reset sample data?')).toBeVisible()); // it fades in
      await userEvent.click(cancelDialog.getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(page(canvasElement).queryByRole('dialog')).toBeNull());
      // The page behind the dialog is hidden from the accessibility tree until the dialog has finished closing.
      await userEvent.click(await canvas.findByRole('button', { name: 'Reset sample data' }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText('Reset sample data?')).toBeVisible());
      await userEvent.click(dialog.getByRole('button', { name: 'Reset sample data' }));
      const toast = await page(canvasElement).findByText('Sample data reset');
      await waitFor(() => expect(toast).toBeVisible()); // it fades in
    },
  },
  {
    name: 'stop using the sample data',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Stop using sample data' }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText('Stop using sample data?')).toBeVisible());
      await userEvent.click(dialog.getByRole('button', { name: 'Stop using sample data' }));
      await expect(await page(canvasElement).findByRole('button', { name: 'Get started' })).toBeVisible();
    },
  },
];
