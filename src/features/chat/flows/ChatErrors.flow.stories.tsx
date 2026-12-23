import type { Meta, StoryObj } from '@storybook/react-vite';
import { errorStep } from '../../../../.storybook/flow/chat.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withChatParameters } from '../../../../.storybook/flow/withChatMock';

/**
 * What the AI coach says when Claude can't answer, one story per error, on the sample data with a mocked Claude. Each
 * sends "Bench 80 for 8" and checks the message and its action. Reproduce one with
 * `pnpm stories:run flows-ai-coach-errors--<story>`.
 */
const meta = {
  title: 'Flows/AI coach errors',
  decorators: flowDecoratorsWith(withChatParameters),
  parameters: { ...flowParameters, flow: { route: 'history' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const play = (name: string, message: string | RegExp, button?: string) => {
  const steps = [errorStep(name, message, button)];
  return ({ canvasElement }: { canvasElement: HTMLElement }) => replay(canvasElement, steps, name);
};

/** A key Anthropic refuses: Fix the key opens the key form. */
export const BadKey: Story = {
  parameters: { chat: { replies: [{ status: 401 }] } },
  play: play('bad key', "Anthropic didn't accept your API key.", 'Fix the key'),
};

/** No credit: top up, then Try again resends the message. */
export const NoCredit: Story = {
  parameters: { chat: { replies: [{ status: 402 }] } },
  play: play('no credit', /out of credit/, 'Try again'),
};

/** Offline: everything else still works. */
export const Offline: Story = {
  parameters: { chat: { replies: [{ offline: true }, { offline: true }, { offline: true }] } },
  play: play('offline', /You're offline/, 'Try again'),
};

/** Claude is busy (the client retries twice first). */
export const Overloaded: Story = {
  parameters: { chat: { replies: [{ status: 529 }, { status: 529 }, { status: 529 }] } },
  play: play('overloaded', 'Claude is busy right now. Try again in a moment.', 'Try again'),
};

/** A refusal, with nothing to retry. */
export const Refused: Story = {
  parameters: { chat: { replies: [{ stopReason: 'refusal' }] } },
  play: play('refused', "The AI coach can't help with that."),
};

/** A conversation that is too long offers a new one. */
export const TooLong: Story = {
  parameters: { chat: { replies: [{ stopReason: 'model_context_window_exceeded' }] } },
  play: play('too long', 'This conversation is too long to continue.', 'New conversation'),
};
