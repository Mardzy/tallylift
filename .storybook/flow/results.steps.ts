import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The region of the past day that is open. */
const pastWorkout = (canvas: Parameters<Step['run']>[0]['canvas']) =>
  canvas.getByRole('region', { name: 'Past workout' });
/** A set's row in the open day's table, counted from 1. */
const setRow = (canvasElement: HTMLElement, n: number) => canvasElement.querySelectorAll('table tbody tr')[n - 1];
/** Back to the Results list from a day or a review. */
const backToResults = async (canvas: Parameters<Step['run']>[0]['canvas']) => {
  await userEvent.click(canvas.getByRole('link', { name: 'Back', exact: true }));
  await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible());
};

/**
 * Results' flow on the sample data (Sam, 2026-12-08 done, 2026-12-11 planned and not done), as steps for
 * `Flows/Results`. They live here, not in `src`, because Code rule 5 keeps `await` out of `src` files that are not
 * state hooks. The flow opens on `#/history` at phone width.
 */
export const resultsSteps: Step[] = [
  {
    name: 'see the list',
    run: async ({ canvas }) => {
      await waitFor(() => expect(canvas.getByRole('heading', { name: 'Dec. 2026' })).toBeVisible());
      await expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible();
      await expect(canvas.getByRole('link', { name: 'Week 50, 2026' })).toBeVisible();
      await expect(canvas.getByText("Dec. 8 '26 · 5 sets")).toBeVisible();
    },
  },
  {
    name: 'open a done day',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByText("Dec. 8 '26 · 5 sets"));
      await waitFor(() => expect(pastWorkout(canvas)).toHaveTextContent("Dec. 8 '26"));
      await expect(pastWorkout(canvas)).toHaveTextContent('Underhand Lat Pulldown');
    },
  },
  {
    name: 'edit a set',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Edit set 3' }));
      const reps = canvas.getByLabelText('Reps', { exact: true });
      await userEvent.clear(reps);
      await userEvent.type(reps, '9');
      const update = canvas.getByRole('button', { name: 'Update set 3' });
      await waitFor(() => expect(update).toBeEnabled());
      await userEvent.click(update);
      await waitFor(() => expect(setRow(canvasElement, 3)).toHaveTextContent('50 × 9'));
    },
  },
  {
    name: 'open a day not done',
    run: async ({ canvas }) => {
      await backToResults(canvas);
      await expect(canvas.getByText("Dec. 11 '26 · Not done")).toBeVisible();
      const logItNow = canvas.getByRole('link', { name: /^Log it now: Pull A/ });
      await expect(logItNow).toHaveAttribute('href', '#/history/2026-12-11');
      await userEvent.click(logItNow);
      await waitFor(() => expect(pastWorkout(canvas)).toHaveTextContent("Dec. 11 '26"));
      await expect(location.hash).toBe('#/history/2026-12-11');
    },
  },
  {
    name: 'open the weekly review',
    run: async ({ canvas }) => {
      await backToResults(canvas);
      await userEvent.click(canvas.getByRole('link', { name: 'Week 50, 2026' }));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Week 50, 2026' })).toBeVisible());
      await expect(canvas.getByRole('region', { name: 'Lifts' })).toHaveTextContent('Underhand Lat Pulldown');
      // The third proposal, the structural one, is the one still undecided.
      const proposal = canvas
        .getByRole('heading', { name: 'Add a Pull B session with a horizontal row' })
        .closest('div')!;
      await expect(within(proposal).getByText('undecided')).toBeVisible();
    },
  },
];
