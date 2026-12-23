import type { Meta, StoryObj } from '@storybook/react-vite';
import { connectPublicRepository, connectWithToken } from '../../../.storybook/scene/syncSteps';
import { withScreen } from '../../../.storybook/scene/screen';
import { withFakeGitHub } from '../../../.storybook/scene/withGitHub';
import { GitHubSetup } from './GitHubSetup';

const connected = async () => undefined;
const back = () => undefined;

/**
 * The welcome screen's step that connects a GitHub repository, one story per state, against a fake GitHub
 * (`me/training`, no real network and no real token). A story is a state, not a journey: the taps that lead to the form
 * are in the Playwright specs.
 */
const meta = {
  title: 'Screens/GitHub setup',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [withFakeGitHub, withScreen()],
  render: () => <GitHubSetup onConnected={connected} onBack={back} />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The form: repository, branch (main), token with its hint, and Connect. */
export const Form: Story = {};

/** A fine-grained token that GitHub answers 401 to is refused in words, and nothing is saved. */
export const TokenRefused: Story = {
  play: connectWithToken('github_pat_expired', "didn't accept that token"),
};

/** A public repository is not connected at once: the form warns, and Connect becomes Connect anyway. */
export const PublicRepository: Story = {
  play: connectPublicRepository,
};

/** A classic token is refused before any request, and the message says to make a fine-grained one. */
export const ClassicTokenRefused: Story = {
  play: connectWithToken('ghp_classic', 'classic token'),
};
