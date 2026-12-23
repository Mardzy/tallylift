import type { Meta, StoryObj } from '@storybook/react-vite';
import { firstRunBuilderSteps as steps } from '../../../../.storybook/flow/firstRun.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withFreshInstall } from '../../../../.storybook/flow/withFreshInstall';

/**
 * First run, building a split: from the welcome through the builder (how to train, edit the sessions, check) to Train
 * with the first session ready. Each story replays the steps before it:
 * `pnpm stories:run flows-first-run-build-my-split--<story>`.
 */
const meta = {
  title: 'Flows/First run build my split',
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

/** Build my split opens the builder on its first step, how you want to train. */
export const OpenTheBuilder: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open the builder'),
};

/** "I'm not sure yet" moves straight on to one full body session of eight exercises. */
export const ChooseFullBody: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'choose full body'),
};

/** Remove asks first, then the session has seven exercises. */
export const RemoveAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'remove an exercise'),
};

/** Add an exercise puts the one picked at the end of the session. */
export const AddAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'add an exercise'),
};

/** Next shows the sets each muscle group gets round the split and what is missing. */
export const CheckTheSplit: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'check the split'),
};

/** Start this split opens Train on the first session, with the placeholder-weights hint. */
export const StartTheSplit: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'start the split'),
};
