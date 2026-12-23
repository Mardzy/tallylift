import type { Meta, StoryObj } from '@storybook/react-vite';
import { errorStep } from '../../../../.storybook/flow/chat.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withChatParameters } from '../../../../.storybook/flow/withChatMock';

/**
 * What the AI coach says when Claude can't answer, one story per error, on the sample data with a mocked Claude. Each
 * sends "Bench 80 for 8" and checks the message and its action; the replies are what Claude would have said.
 * Reproduce one with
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

/** A rate limit says how long to wait (the client retries twice, waiting as the API says, before it gives up). */
export const RateLimited: Story = {
  parameters: { chat: { replies: Array.from({ length: 3 }, () => ({ status: 429, retryAfter: 1 })) } },
  play: play('rate limited', /Try again in 1 second\./, 'Try again'),
};

/** Claude keeps calling tools and is cut off after 12 steps: nothing is half written, and saying so carries on. */
export const StepLimit: Story = {
  parameters: {
    chat: { replies: Array.from({ length: 12 }, () => ({ tools: [['get_today', {}]] as [string, unknown][] })) },
  },
  play: play('step limit', /stopped after too many steps/),
};

/** A command that finds nothing: the notice offers the names it did find, as buttons that send one. */
export const NotFound: Story = {
  parameters: {
    chat: {
      replies: [
        // 2026-12-04's workout is done, so a set with no exercise named has nowhere to go:
        // its exercises are the candidates.
        { tools: [['log_sets', { date: '2026-12-04', sets: [{ load: 80, reps: 8 }] }]] },
        { text: 'Which one did you mean?' },
      ],
    },
  },
  play: play('not found', /that change was not written/, 'Cable Curl'),
};

/** A change to a log that moved on is refused, and Try again sends the message once more. */
export const Stale: Story = {
  parameters: {
    chat: {
      replies: [
        // The set is 20 x 8 in the file; the model saw something else, so the guard refuses.
        {
          tools: [
            [
              'edit_set',
              { date: '2026-12-04', exercise: 'Cable Curl', set: 1, expected: { load: 99, reps: 8 }, load: 80 },
            ],
          ],
        },
        { text: 'It changed elsewhere.' },
      ],
    },
  },
  play: play('stale', /Your log changed on another device/, 'Try again'),
};
