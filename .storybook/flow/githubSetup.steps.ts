import { expect, userEvent, waitFor } from 'storybook/test';
import { GOOD_TOKEN } from './fakeGitHub';
import type { Step } from './steps';

/**
 * Connecting GitHub from the welcome screen, as steps for `Flows/GitHub setup`. They live here, not in `src`, because
 * Code rule 5 keeps `await` out of `src` files that are not state hooks. The flow starts on a device that has never run
 * the app, with a fake GitHub (`me/training`) in place of api.github.com.
 */
export const githubSetupSteps: Step[] = [
  {
    name: 'open the GitHub setup',
    run: async ({ canvas }) => {
      await userEvent.click(await canvas.findByRole('button', { name: 'Get started' }));
      await userEvent.click(await canvas.findByRole('button', { name: 'Sync with GitHub' }));
      await expect(await canvas.findByRole('heading', { name: 'Sync with GitHub' })).toBeVisible();
      await expect(canvas.getByLabelText('Repository')).toBeVisible();
      await expect(canvas.getByLabelText('Branch')).toHaveValue('main');
    },
  },
  {
    name: 'a token GitHub does not accept',
    run: async ({ canvas }) => {
      await userEvent.type(canvas.getByLabelText('Repository'), 'me/training');
      await userEvent.type(canvas.getByLabelText('Token'), 'github_pat_expired');
      await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));
      await expect(await canvas.findByRole('alert')).toHaveTextContent("didn't accept that token");
    },
  },
  {
    name: 'a classic token',
    run: async ({ canvas }) => {
      const token = canvas.getByLabelText('Token');
      await userEvent.clear(token);
      await userEvent.type(token, 'ghp_classic');
      await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));
      await waitFor(() => expect(canvas.getByRole('alert')).toHaveTextContent('classic token'));
    },
  },
  {
    name: 'connect the repository',
    run: async ({ canvas }) => {
      const token = canvas.getByLabelText('Token');
      await userEvent.clear(token);
      await userEvent.type(token, GOOD_TOKEN);
      await userEvent.click(canvas.getByRole('button', { name: 'Connect' }));
      await expect(await canvas.findByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect(await canvas.findByRole('link', { name: 'GitHub sync' })).toBeVisible();
    },
  },
];
