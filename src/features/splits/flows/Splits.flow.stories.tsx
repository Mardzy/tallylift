import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { splitsSteps as steps } from '../../../../.storybook/flow/splits.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * Splits, on the sample data (athlete Sam): the list, a session, an exercise and its form, the rotation, and Pause and
 * Resume. Each story replays the steps before it, so a Splits bug reproduces in one command:
 * `pnpm stories:run flows-splits--<story>`.
 */
const meta = {
  title: 'Flows/Splits',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'splits' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The active split with its rotation, the sessions, and Pause and End. */
export const SeeTheSplits: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the splits'),
};

/** A session opens beside the list with its exercises. */
export const OpenASession: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open a session'),
};

/** The exercise form changes the sets of one exercise and the session shows them. */
export const EditAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit an exercise'),
};

/** Add exercise puts a new exercise at the end of the session. */
export const AddAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'add an exercise'),
};

/** Edit split adds a session to the rotation and the list shows the new order. */
export const EditTheRotation: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit the rotation'),
};

/** Pause asks first, then Train stops following the split and the page offers Resume. */
export const PauseTheSplit: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'pause the split'),
};

/** Resume makes the split active again. */
export const ResumeTheSplit: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'resume the split'),
};
