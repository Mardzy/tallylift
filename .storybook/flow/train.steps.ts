import { expect, userEvent, waitFor } from 'storybook/test';
import type { Step } from './steps';

/** The exercise list. */
const exercises = (canvasElement: HTMLElement) => canvasElement.querySelector('ol[aria-label=Exercises]')!;
const setRow = (canvasElement: HTMLElement, n: number) => canvasElement.querySelectorAll('table tbody tr')[n - 1];

/**
 * Train's flow on the sample data (Sam, Pull A, 2026-12-11), as steps for `Flows/Train`. They live here, not in `src`,
 * because Code rule 5 keeps `await` out of `src` files that are not state hooks.
 */
export const trainSteps: Step[] = [
  {
    name: 'start today’s session',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Pull A' })).toBeVisible());
      await expect(canvas.getByRole('heading', { level: 3 })).toHaveTextContent('Underhand Lat Pulldown');
      await expect(canvas.getByLabelText('Weight (kg)', { exact: true })).toHaveValue('62.5');
      await expect(canvas.getByLabelText('Reps', { exact: true })).toHaveValue('8');
    },
  },
  {
    name: 'log a set',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Log set 1' }));
      await waitFor(() => expect(setRow(canvasElement, 1)).toHaveTextContent('62.5 × 8'));
      await expect(canvas.getByText('Set 2 · target 50 × 10')).toBeVisible();
    },
  },
  {
    name: 'edit the set',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Edit set 1' }));
      await expect(canvas.getByText('Editing set 1')).toBeVisible();
      const reps = canvas.getByLabelText('Reps', { exact: true });
      await userEvent.clear(reps);
      await userEvent.type(reps, '12');
      const update = canvas.getByRole('button', { name: 'Update set 1' });
      await waitFor(() => expect(update).toBeEnabled()); // a tap right after a save is held for a moment
      await userEvent.click(update);
      await waitFor(() => expect(setRow(canvasElement, 1)).toHaveTextContent('62.5 × 12'));
    },
  },
  {
    name: 'finish the session',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Mark exercise done' }));
      await waitFor(() => expect(exercises(canvasElement).children[0]).toHaveTextContent('✓'));
      await userEvent.click(openExercise(canvasElement, 2));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 3 })).toHaveTextContent('Cable Curl'));
      await userEvent.click(canvas.getByRole('button', { name: 'Mark exercise done' }));
      await waitFor(() => expect(canvas.getByText('Session complete')).toBeVisible());
    },
  },
];

/** The button that opens exercise `n` in the list. */
function openExercise(canvasElement: HTMLElement, n: number): HTMLElement {
  return exercises(canvasElement).children[n - 1]!.querySelector('button')!;
}
