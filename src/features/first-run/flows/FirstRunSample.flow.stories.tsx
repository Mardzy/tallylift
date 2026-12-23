import type { Meta, StoryObj } from '@storybook/react-vite';
import { firstRunSampleSteps as steps } from '../../../../.storybook/flow/firstRun.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withFreshInstall } from '../../../../.storybook/flow/withFreshInstall';

/**
 * First run, trying the sample data: the welcome, how to start, and Try with sample data. Each story replays the steps
 * before it, so a bug reproduces in one command: `pnpm stories:run flows-first-run-sample-data--<story>`.
 */
const meta = {
  title: 'Flows/First run sample data',
  decorators: flowDecoratorsWith(withFreshInstall),
  parameters: { ...flowParameters, flow: { route: 'today' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** A fresh install opens on the welcome, with the health notice and Get started. */
export const SeeTheWelcome: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the welcome'),
};

/** Get started records the agreement and shows the ways to start. */
export const GetStarted: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'get started'),
};

/** Try with sample data opens the app on Train, with Sam's history and no first-run hints. */
export const TryTheSampleData: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'try the sample data'),
};
