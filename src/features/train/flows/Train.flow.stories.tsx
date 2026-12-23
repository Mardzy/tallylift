import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { trainSteps as steps } from '../../../../.storybook/flow/train.steps';

/**
 * Train, start to finish, on the sample data (athlete Sam, Pull A, 2026-12-11): open today's session, log a set,
 * edit it, finish the session. Each story replays the steps before it, so a Train bug reproduces in one command:
 * `pnpm stories:run flows-train--<story>`.
 */
const meta = {
  title: 'Flows/Train',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'today' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The session opens on its first exercise with the targets filled in. */
export const StartSession: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'start today’s session'),
};

/** Set 1 is saved and the entry moves on to set 2. */
export const LogASet: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'log a set'),
};

/** The logged set is reopened and its reps change from 8 to 12. */
export const EditTheSet: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit the set'),
};

/** Both exercises are marked done and Train says the session is complete. */
export const FinishTheSession: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'finish the session'),
};
