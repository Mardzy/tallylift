import type { Meta, StoryObj } from '@storybook/react-vite';
import { chatReplies, chatSteps as steps } from '../../../../.storybook/flow/chat.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withChatParameters } from '../../../../.storybook/flow/withChatMock';

/**
 * The AI coach, on the sample data (athlete Sam) with a mocked Claude and a saved key: open it from the button, ask a
 * question, log a set, Undo it, and start a new conversation. No request leaves the page. Each story replays the steps
 * before it, so a bug reproduces in one command: `pnpm stories:run flows-ai-coach--<story>`.
 */
const meta = {
  title: 'Flows/AI coach',
  decorators: flowDecoratorsWith(withChatParameters),
  parameters: { ...flowParameters, flow: { route: 'history' }, chat: { replies: chatReplies } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The AI coach button opens the drawer on the empty chat, above the composer. */
export const OpenTheAiCoach: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open the AI coach'),
};

/** A question gets a streamed answer and writes nothing. */
export const AskAQuestion: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'ask a question'),
};

/** "62.5 for 8" is saved at once and shows as one action line with Undo. */
export const LogASet: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'log a set'),
};

/** Undo removes the set, and the line is struck through as Undone. */
export const UndoIt: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'undo it'),
};

/** New conversation clears the transcript and the empty chat returns. */
export const StartANewConversation: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'start a new conversation'),
};
