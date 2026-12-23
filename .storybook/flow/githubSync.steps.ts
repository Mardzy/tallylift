import { expect, userEvent, waitFor, within } from 'storybook/test';
import { todayIso } from '../../lib/dates';
import { fakeGitHub } from './fakeGitHub';
import type { FlowContext, Step } from './steps';

/** The whole page: dialogs and toasts are drawn outside the story's canvas, in a portal. */
const page = (canvasElement: HTMLElement) => within(canvasElement.ownerDocument.body);

const gh = () => {
  if (!fakeGitHub) throw new Error('The fake GitHub is not installed: use withFakeGitHub');
  return fakeGitHub;
};
const status = ({ canvas }: FlowContext) => canvas.findByRole('status', { name: 'Sync status' });
const syncNow = ({ canvas }: FlowContext) => userEvent.click(canvas.getByRole('button', { name: 'Sync now' }));

/** Log one Bench Press set, 80 x 5, on Quick add, then come back to the sync screen. */
async function logSet({ canvas, canvasElement }: FlowContext) {
  await userEvent.click(await canvas.findByRole('link', { name: 'Quick add' }));
  await userEvent.type(await canvas.findByLabelText('Weight (kg)', { exact: true }), '80');
  await userEvent.type(canvas.getByLabelText('Reps', { exact: true }), '5');
  await userEvent.click(canvas.getByRole('button', { name: 'Save set' }));
  await expect(await page(canvasElement).findByText(/80 × 5/)).toBeVisible();
  await userEvent.click(canvas.getByRole('link', { name: 'GitHub sync' }));
  await expect(await canvas.findByRole('heading', { level: 1, name: 'GitHub sync' })).toBeVisible();
}

/** The same line changed on GitHub and here: this device logs a set, and someone else edits the first one. */
async function makeConflict(ctx: FlowContext) {
  await logSet(ctx);
  const day = dayFile();
  await gh().external({ [day]: gh().file(day)!.replace('80x5', '80x3') });
  await syncNow(ctx);
  await expect(await ctx.canvas.findByRole('region', { name: 'Files that need a choice' })).toBeVisible();
}

/** The log file the sets go to: today's (the local date, as the app reads it), in the fake repository's one athlete. */
const dayFile = () => `athletes/me/log/${todayIso()}.md`;

/**
 * The GitHub sync screen on a device already connected to the fake repository (`me/training`), as steps for
 * `Flows/GitHub sync`: synced, waiting, offline, a conflict and the two ways out of it, a set-aside copy, and
 * Disconnect. They live here, not in `src`, because Code rule 5 keeps `await` out of `src` files that are not state
 * hooks. The flow opens on `#/more/sync`, and logs made-up sets only.
 */
export const githubSyncSteps: Step[] = [
  {
    name: 'see it synced',
    run: async ctx => {
      await waitFor(() => expect(ctx.canvas.getByRole('heading', { level: 1, name: 'GitHub sync' })).toBeVisible());
      const bar = await status(ctx);
      await expect(bar).toHaveTextContent('me/training · main');
      await waitFor(() => expect(bar).toHaveTextContent('Everything is synced'));
    },
  },
  {
    name: 'log a set and see it wait',
    run: async ctx => {
      await logSet(ctx);
      await expect(await status(ctx)).toHaveTextContent('1 change waiting to sync');
    },
  },
  {
    name: 'sync now',
    run: async ctx => {
      await syncNow(ctx);
      await waitFor(async () => expect(await status(ctx)).toHaveTextContent('Everything is synced'));
      await expect(gh().commits()).toHaveLength(2); // the repository's own, and this device's one commit
    },
  },
  {
    name: 'sync while offline',
    run: async ctx => {
      await logSet(ctx);
      gh().down = true;
      await syncNow(ctx);
      await waitFor(async () =>
        expect(await status(ctx)).toHaveTextContent('Offline: changes are kept on this device'),
      );
      await expect(await status(ctx)).toHaveTextContent('1 change waiting to sync'); // nothing was lost
      gh().down = false;
      await syncNow(ctx);
      await waitFor(async () => expect(await status(ctx)).toHaveTextContent('Everything is synced'));
    },
  },
  {
    name: 'a file needs a choice',
    run: async ctx => {
      await makeConflict(ctx);
      await expect(await status(ctx)).toHaveTextContent('1 file needs you to pick a copy');
      await expect(ctx.canvas.getByRole('button', { name: /^Keep mine/ })).toBeVisible();
      await expect(ctx.canvas.getByRole('button', { name: /^Keep GitHub's/ })).toBeVisible();
    },
  },
  {
    name: 'keep mine',
    run: async ctx => {
      await userEvent.click(ctx.canvas.getByRole('button', { name: /^Keep mine/ }));
      await waitFor(async () => expect(await status(ctx)).toHaveTextContent('Everything is synced'));
      await expect(ctx.canvas.queryByRole('region', { name: 'Files that need a choice' })).toBeNull();
    },
  },
  {
    name: 'keep GitHub’s and see the set-aside copy',
    run: async ctx => {
      await makeConflict(ctx);
      await userEvent.click(ctx.canvas.getByRole('button', { name: /^Keep GitHub's/ }));
      const copies = await ctx.canvas.findByRole('region', { name: 'Set-aside copies' });
      await expect(copies).toHaveTextContent('set aside');
      await expect(ctx.canvas.queryByRole('region', { name: 'Files that need a choice' })).toBeNull();
    },
  },
  {
    name: 'put a copy back',
    run: async ctx => {
      const copies = ctx.canvas.getByRole('region', { name: 'Set-aside copies' });
      await userEvent.click(within(copies).getByRole('button', { name: /^Put back/ }));
      await waitFor(() => expect(ctx.canvas.queryByRole('region', { name: 'Set-aside copies' })).toBeNull());
      await expect(await status(ctx)).toHaveTextContent('1 change waiting to sync');
    },
  },
  {
    name: 'delete a copy',
    run: async ctx => {
      await syncNow(ctx);
      await waitFor(async () => expect(await status(ctx)).toHaveTextContent('Everything is synced'));
      await makeConflict(ctx);
      await userEvent.click(ctx.canvas.getByRole('button', { name: /^Keep GitHub's/ }));
      const copies = await ctx.canvas.findByRole('region', { name: 'Set-aside copies' });
      await userEvent.click(within(copies).getByRole('button', { name: /^Delete/ }));
      await waitFor(() => expect(ctx.canvas.queryByRole('region', { name: 'Set-aside copies' })).toBeNull());
      await waitFor(async () => expect(await status(ctx)).toHaveTextContent('Everything is synced'));
    },
  },
  {
    name: 'disconnect',
    run: async ({ canvas, canvasElement }) => {
      await userEvent.click(canvas.getByRole('button', { name: 'Disconnect' }));
      const dialog = within(await page(canvasElement).findByRole('dialog'));
      await waitFor(() => expect(dialog.getByText('Disconnect GitHub?')).toBeVisible()); // it fades in
      await expect(dialog.getByText(/^The token is removed from this device/)).toBeVisible();
      await userEvent.click(dialog.getByRole('button', { name: 'Disconnect' }));
      await expect(await page(canvasElement).findByRole('button', { name: 'Get started' })).toBeVisible();
    },
  },
];
