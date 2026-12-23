import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);
/** The exercise rows of Session 1: the groups in its section that have a Remove button, not any other group. */
const exercises = (canvas: ReturnType<typeof within>) =>
  within(canvas.getByRole('region', { name: 'Session 1' }))
    .getAllByRole('group')
    .filter(row => within(row).queryByRole('button', { name: /^Remove / }));

/**
 * The first-run flows on a fresh install, as steps for `Flows/First run ...`. They live here, not in `src`, because
 * Code rule 5 keeps `await` out of `src` files that are not state hooks. Each opens on the welcome screen, with no
 * data folder, and shares these first two steps.
 */
const welcome: Step = {
  name: 'see the welcome',
  run: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Get started' })).toBeVisible();
    await expect(canvas.getByText('Log sets fast. Your data stays yours.')).toBeVisible();
    await expect(canvas.getByRole('region', { name: 'Before you start' })).toBeVisible();
  },
};

const start: Step = {
  name: 'get started',
  run: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Get started' }));
    await expect(await canvas.findByText('How do you want to start?')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Build my split' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Import a shared split' })).toBeDisabled();
  },
};

/** Welcome, then Try with sample data: the app opens on Sam's history. */
export const firstRunSampleSteps: Step[] = [
  welcome,
  start,
  {
    name: 'try the sample data',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Try with sample data' }));
      await expect(await canvas.findByRole('navigation', { name: 'Main' })).toBeVisible();
      await waitFor(() =>
        expect(canvas.getByRole('heading', { level: 3 })).toHaveTextContent('Underhand Lat Pulldown'),
      );
      await expect(canvas.queryByRole('note', { name: 'First session hint' })).toBeNull();
    },
  },
];

/** Welcome, then Start empty: Train says nothing is planned and points to Build my split. */
export const firstRunEmptySteps: Step[] = [
  welcome,
  start,
  {
    name: 'start empty',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Start empty' }));
      await expect(await canvas.findByText('Nothing planned yet')).toBeVisible();
      await expect(canvas.getByRole('link', { name: 'Build my split' })).toBeVisible();
      await expect(canvas.getByRole('link', { name: 'Log a workout' })).toBeVisible();
    },
  },
];

/** Welcome, Build my split, and "I'm not sure yet" (full body), through the check, to Train with the first-session hint. */
export const firstRunBuilderSteps: Step[] = [
  welcome,
  start,
  {
    name: 'open the builder',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Build my split' }));
      await expect(await canvas.findByRole('heading', { name: 'How do you want to train?' })).toBeVisible();
      await expect(canvas.getByRole('radio', { name: /not sure yet/ })).toBeVisible();
      await expect(canvas.getByRole('radio', { name: /Build my own/ })).toBeVisible();
    },
  },
  {
    name: 'choose full body',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('radio', { name: /not sure yet/ }));
      await expect(await canvas.findByText('Step 2 of 3')).toBeVisible(); // choosing moves straight on
      await expect(exercises(canvas)).toHaveLength(8);
    },
  },
  {
    name: 'remove an exercise',
    run: async ({ canvas, canvasElement }) => {
      const label = exercises(canvas)[1]!.getAttribute('aria-label')!;
      await userEvent.click(canvas.getByRole('button', { name: `Remove ${label}` }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByRole('button', { name: 'Remove' })).toBeVisible()); // it fades in
      await userEvent.click(dialog.getByRole('button', { name: 'Remove' }));
      await waitFor(() => expect(exercises(canvas)).toHaveLength(7));
    },
  },
  {
    name: 'add an exercise',
    run: async ({ canvas }) => {
      await userEvent.selectOptions(canvas.getByLabelText('Add an exercise'), 'Barbell Bench Press');
      await waitFor(() => expect(canvas.getByRole('group', { name: 'Barbell Bench Press' })).toBeVisible());
      await expect(exercises(canvas)).toHaveLength(8);
    },
  },
  {
    name: 'check the split',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Next' }));
      await expect(await canvas.findByText('Step 3 of 3')).toBeVisible();
      await expect(canvas.getByRole('region', { name: 'Sets per round' })).toHaveTextContent('chest');
      await expect(canvas.getByRole('region', { name: 'Notes' })).toBeVisible();
    },
  },
  {
    name: 'start the split',
    run: async ({ canvas }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Start this split' }));
      await expect(await canvas.findByRole('note', { name: 'First session hint' })).toBeVisible();
      await expect(canvas.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect(canvas.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Leg Press');
    },
  },
];
