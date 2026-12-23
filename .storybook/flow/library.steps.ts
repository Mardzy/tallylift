import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

type Canvas = Parameters<Step['run']>[0]['canvas'];
/** The "N of M exercises" line under the search box. */
const count = (canvas: Canvas) => canvas.getByRole('status');
/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
/**
 * The exercise library's flow on the sample data (Sam), as steps for `Flows/Exercises library`. They live here, not in
 * `src`, because Code rule 5 keeps `await` out of `src` files that are not state hooks. The flow opens on
 * `#/exercises` at the Storybook viewport (1280 px), where the list and the open exercise sit side by side.
 */
export const librarySteps: Step[] = [
  {
    name: 'see the list',
    run: async ({ canvas }) => {
      await waitFor(() => expect(count(canvas)).toHaveTextContent(/^\d+ of \d+ exercises$/));
      await expect(canvas.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible();
      await expect(canvas.getByRole('link', { name: /^Underhand Lat Pulldown/ })).toBeVisible();
    },
  },
  {
    name: 'search',
    run: async ({ canvas }) => {
      const all = /^(\d+) of/.exec(count(canvas).textContent!)![1]!;
      await userEvent.type(canvas.getByRole('searchbox', { name: 'Search exercises' }), 'pulldown');
      await waitFor(() => expect(count(canvas)).not.toHaveTextContent(new RegExp(`^${all} of`)));
      await expect(canvas.getByRole('link', { name: /^Underhand Lat Pulldown/ })).toBeVisible();
      await expect(canvas.queryByRole('link', { name: /^Chest Fly/ })).toBeNull();
      await userEvent.clear(canvas.getByRole('searchbox', { name: 'Search exercises' }));
    },
  },
  {
    name: 'filter',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filter', exact: true }));
      const sheet = within(await page(canvasElement).findByRole('dialog', { name: 'Filter exercises' }));
      const all = /^(\d+) of/.exec(count(canvas).textContent!)![1]!;
      await userEvent.click(sheet.getAllByRole('checkbox')[0]!);
      await userEvent.click(sheet.getByRole('button', { name: /^Show \d+ results?$/ }));
      await canvas.findByLabelText('Active filters');
      await expect(await canvas.findAllByLabelText(/^Remove filter /)).toHaveLength(1);
      await expect(canvas.getByRole('button', { name: /^Filter \(1\)$/ })).toBeVisible();
      await waitFor(() => expect(count(canvas)).not.toHaveTextContent(new RegExp(`^${all} of`)));
      await expect(canvas.queryByRole('link', { name: /^Underhand Lat Pulldown/ })).toBeNull(); // not a barbell lift
      await userEvent.click(await canvas.findByLabelText(/^Remove filter /));
      await waitFor(() => expect(canvas.queryByLabelText('Active filters')).toBeNull());
      await waitFor(() => expect(count(canvas)).toHaveTextContent(new RegExp(`^${all} of`)));
    },
  },
  {
    name: 'open an exercise',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: /^Underhand Lat Pulldown/ }));
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Underhand Lat Pulldown' })).toBeVisible());
      await expect(canvas.getByRole('heading', { name: 'Your history' })).toBeVisible();
      await expect(canvas.getByRole('button', { name: 'Archive' })).toBeVisible();
    },
  },
  {
    name: 'archive it',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Archive' }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText('Archive Underhand Lat Pulldown?')).toBeVisible()); // it fades in
      await userEvent.click(dialog.getByRole('button', { name: 'Archive' }));
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Restore' })).toBeVisible());
      await expect(canvas.getByText(/^Archived: hidden from pickers/)).toBeVisible();
    },
  },
  {
    name: 'undo the archive',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(await page(canvasElement).findByRole('button', { name: 'Undo' }));
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Archive' })).toBeVisible());
      await expect(await canvas.findByRole('link', { name: /^Underhand Lat Pulldown/ })).toBeVisible(); // back in the list
    },
  },
  {
    name: 'add an exercise',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('link', { name: 'Add exercise' }));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Add exercise' })).toBeVisible());
      await userEvent.type(canvas.getByLabelText(/^Name/), 'Seated Cable Row Wide');
      await userEvent.click(canvas.getByRole('button', { name: 'Add exercise' }));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Exercises' })).toBeVisible());
      await userEvent.type(canvas.getByRole('searchbox', { name: 'Search exercises' }), 'wide');
      await expect(await canvas.findByRole('link', { name: /^Seated Cable Row Wide/ })).toBeVisible();
    },
  },
];
