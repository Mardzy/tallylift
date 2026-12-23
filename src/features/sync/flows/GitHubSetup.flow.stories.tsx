import type { Meta, StoryObj } from '@storybook/react-vite';
import { welcomeDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { githubSetupSteps as steps } from '../../../../.storybook/flow/githubSetup.steps';
import { replay } from '../../../../.storybook/flow/steps';
import { withFakeGitHub } from '../../../../.storybook/flow/withFakeGitHub';

/**
 * Connecting a GitHub repository from the welcome screen, on a device that has never run the app, against a fake
 * GitHub (`me/training`): the setup form, a token GitHub refuses, a classic token, and the connection. Each story
 * replays the steps before it, so a setup bug reproduces in one command: `pnpm stories:run flows-github-setup--<story>`.
 */
const meta = {
  title: 'Flows/GitHub setup',
  decorators: welcomeDecoratorsWith(withFakeGitHub),
  parameters: flowParameters,
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Get started, then Sync with GitHub, opens the form for the repository, branch and token. */
export const OpenTheSetup: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open the GitHub setup'),
};

/** A token GitHub answers 401 to is refused in words, and nothing is saved. */
export const ATokenIsRefused: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'a token GitHub does not accept'),
};

/** A classic token is refused before any request, and the message says to make a fine-grained one. */
export const AClassicToken: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'a classic token'),
};

/** A fine-grained token for the repository connects, and the app opens with GitHub sync in the menu. */
export const ConnectTheRepository: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'connect the repository'),
};
