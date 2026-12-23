import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  batchCancelSteps,
  batchReplies,
  batchSteps,
  confirmCancelSteps,
  confirmReplies,
  confirmSteps,
  correctReplies,
  correctSteps,
  deleteCancelSteps,
  deleteReplies,
  deleteSteps,
} from '../../../../.storybook/flow/chatCards.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withChatParameters } from '../../../../.storybook/flow/withChatMock';

/**
 * The AI coach's cards and corrections, on Train with the sample data (athlete Sam) and a mocked Claude: the confirm
 * card for numbers not typed this turn, correcting and deleting a set, and the 20-write batch card. Each opens the AI
 * coach from Train's … menu. No request leaves the page. Reproduce one with
 * `pnpm stories:run flows-ai-coach-cards--<story>`.
 */
const meta = {
  title: 'Flows/AI coach cards',
  decorators: flowDecoratorsWith(withChatParameters),
  parameters: { ...flowParameters, flow: { route: 'today' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** "Same as last time" typed no numbers, so 77 kg × 7 waits on a card until the person says Log it. */
export const ConfirmCard: Story = {
  parameters: { chat: { replies: confirmReplies('Logged.') } },
  play: ({ canvasElement }) => replay(canvasElement, confirmSteps, 'ask for the same as last time'),
};

/** Log it writes the set and the card becomes one action line. */
export const ConfirmLogIt: Story = {
  parameters: { chat: { replies: confirmReplies('Logged.') } },
  play: ({ canvasElement }) => replay(canvasElement, confirmSteps, 'log it'),
};

/** Cancel writes nothing and leaves a Cancelled line. */
export const ConfirmCancel: Story = {
  parameters: { chat: { replies: confirmReplies('Okay, left it.') } },
  play: ({ canvasElement }) => replay(canvasElement, confirmCancelSteps, 'cancel'),
};

/** "The first set was 10" changes the set at once, with Undo. */
export const CorrectASet: Story = {
  parameters: { chat: { replies: correctReplies } },
  play: ({ canvasElement }) => replay(canvasElement, correctSteps, 'correct the set'),
};

/** "Delete the last set" waits on a red delete card. */
export const DeleteCard: Story = {
  parameters: { chat: { replies: deleteReplies('Deleted it.') } },
  play: ({ canvasElement }) => replay(canvasElement, deleteSteps, 'ask to delete the set'),
};

/** Delete removes the set and leaves a Deleted line with Undo. */
export const DeleteIt: Story = {
  parameters: { chat: { replies: deleteReplies('Deleted it.') } },
  play: ({ canvasElement }) => replay(canvasElement, deleteSteps, 'delete it'),
};

/** Undo brings the deleted set back. */
export const UndoTheDelete: Story = {
  parameters: { chat: { replies: deleteReplies('Deleted it.') } },
  play: ({ canvasElement }) => replay(canvasElement, deleteSteps, 'undo the delete'),
};

/** Cancel leaves the set and a Cancelled line. */
export const DeleteCancel: Story = {
  parameters: { chat: { replies: deleteReplies('Left it.') } },
  play: ({ canvasElement }) => replay(canvasElement, deleteCancelSteps, 'cancel the delete'),
};

/** 32 writes in one message: 20 apply with their lines and the other 12 wait on one card. */
export const BatchCard: Story = {
  parameters: { chat: { replies: batchReplies } },
  play: ({ canvasElement }) => replay(canvasElement, batchSteps, 'ask for 32 sets'),
};

/** Apply writes the other 12 as one action with one Undo. */
export const BatchApply: Story = {
  parameters: { chat: { replies: batchReplies } },
  play: ({ canvasElement }) => replay(canvasElement, batchSteps, 'apply the rest'),
};

/** Undo takes back all 12 at once. */
export const BatchUndo: Story = {
  parameters: { chat: { replies: batchReplies } },
  play: ({ canvasElement }) => replay(canvasElement, batchSteps, 'undo the 12'),
};

/** Cancel writes none of the rest. */
export const BatchCancel: Story = {
  parameters: { chat: { replies: batchReplies } },
  play: ({ canvasElement }) => replay(canvasElement, batchCancelSteps, 'cancel the rest'),
};
