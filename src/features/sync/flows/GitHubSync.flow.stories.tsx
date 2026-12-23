import type { Meta, StoryObj } from '@storybook/react-vite';
import { connectedDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { githubSyncSteps as steps } from '../../../../.storybook/flow/githubSync.steps';
import { replay } from '../../../../.storybook/flow/steps';
import { withFakeGitHub } from '../../../../.storybook/flow/withFakeGitHub';

/**
 * GitHub sync, on a device already connected to a fake GitHub (`me/training`): synced, waiting, offline, a conflict
 * and the two ways out of it, set-aside copies, and Disconnect. Each story replays the steps before it, so a sync bug
 * reproduces in one command: `pnpm stories:run flows-github-sync--<story>`.
 */
const meta = {
  title: 'Flows/GitHub sync',
  decorators: connectedDecoratorsWith(withFakeGitHub),
  parameters: { ...flowParameters, flow: { route: 'more/sync' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The repository and branch, and "Everything is synced" once the first sync has pulled the files. */
export const SeeItSynced: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see it synced'),
};

/** A set logged here waits as "1 change waiting to sync". */
export const LogASetAndSeeItWait: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'log a set and see it wait'),
};

/** Sync now sends the waiting changes as one commit. */
export const SyncNow: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'sync now'),
};

/** With no network the changes stay on the device, and the next Sync now sends them. */
export const SyncWhileOffline: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'sync while offline'),
};

/** The same line changed here and on GitHub: the file waits for a choice. */
export const AFileNeedsAChoice: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'a file needs a choice'),
};

/** Keep mine sends this device's file. */
export const KeepMine: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'keep mine'),
};

/** Keep GitHub's takes GitHub's file and sets this device's aside, to put back later. */
export const KeepTheirsAndSeeTheSetAsideCopy: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'keep GitHub’s and see the set-aside copy'),
};

/** Put back returns the set-aside file as a change waiting to sync. */
export const PutACopyBack: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'put a copy back'),
};

/** Delete forgets a set-aside copy for good. */
export const DeleteACopy: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'delete a copy'),
};

/** Disconnect asks first, then removes the token and opens the welcome screen. */
export const Disconnect: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'disconnect'),
};
