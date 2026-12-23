import { expect, userEvent, waitFor, within } from 'storybook/test';
import type { Step } from './steps';

/** The navigation by size: at 1280 px, the sidebar lists Train, Results and every More item. */
const sidebar = (canvas: ReturnType<typeof within>) => canvas.getByRole('navigation', { name: 'Main' });

/**
 * The app shell's flow on the sample data (Sam, 2026-12-11), as steps for `Flows/Shell`: the navigation at the
 * Storybook viewport (1280 px, a sidebar), the screens it reaches, and Back. They live here, not in `src`, because
 * Code rule 5 keeps `await` out of `src` files that are not state hooks.
 */
export const shellSteps: Step[] = [
  {
    name: 'see the navigation',
    run: async ({ canvas }) => {
      await waitFor(() => expect(sidebar(canvas)).toBeVisible());
      const nav = within(sidebar(canvas));
      for (const name of ['Train', 'Results', 'Splits', 'Exercises', 'Profile', 'Settings']) {
        await expect(nav.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
      }
      await expect(nav.getByRole('link', { name: 'Train' })).toHaveAttribute('aria-current', 'page');
    },
  },
  {
    name: 'open Results',
    run: async ({ canvas }) => {
      await userEvent.click(within(sidebar(canvas)).getByRole('link', { name: 'Results' }));
      await waitFor(() => expect(canvas.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible());
      await expect(within(sidebar(canvas)).getByRole('link', { name: 'Results' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    },
  },
  {
    name: 'open a More screen',
    run: async ({ canvas }) => {
      await userEvent.click(within(sidebar(canvas)).getByRole('link', { name: /^Profile/ }));
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Measurements' })).toBeVisible());
    },
  },
  {
    name: 'open Settings',
    run: async ({ canvas }) => {
      await userEvent.click(within(sidebar(canvas)).getByRole('link', { name: /^Settings/ }));
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Data' })).toBeVisible());
    },
  },
  {
    name: 'go back',
    run: async ({ canvas }) => {
      history.back();
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Measurements' })).toBeVisible());
    },
  },
];
