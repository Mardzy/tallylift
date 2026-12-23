import type { Meta, StoryObj } from '@storybook/react-vite';
import { firstRunEmptySteps as steps } from '../../../../.storybook/flow/firstRun.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withFreshInstall } from '../../../../.storybook/flow/withFreshInstall';

/**
 * First run, starting empty: the welcome, how to start, and Start empty. Each story replays the steps before it:
 * `pnpm stories:run flows-first-run-start-empty--<story>`.
 */
const meta = {
  title: 'Flows/First run start empty',
  decorators: flowDecoratorsWith(withFreshInstall),
  parameters: { ...flowParameters, flow: { route: 'today' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** A fresh install opens on the welcome. */
export const SeeTheWelcome: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the welcome'),
};

/** Get started shows the ways to start. */
export const GetStarted: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'get started'),
};

/** Start empty opens Train with nothing planned, and Build my split and Log a workout as the next steps. */
export const StartEmpty: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'start empty'),
};
