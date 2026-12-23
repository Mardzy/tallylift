import type { Meta, StoryObj } from '@storybook/react-vite';
import { coachPlay, seeEmptyChat } from '../../../.storybook/scene/chatScreen';
import { withScreen } from '../../../.storybook/scene/screen';
import { oneSetLogged } from '../../../.storybook/scene/screenData';
import { FloatingButton } from './FloatingButton';

const LAT_PULLDOWN = 'Underhand Lat Pulldown';

/**
 * The AI coach, one story per state, on the sample data (athlete Sam, Pull A) with the clock at 2026-12-11 09:00 and a
 * mocked Claude: no request leaves the page. Each story opens the coach from its button and, where the state needs it,
 * sends one message. Each story sets up its own
 * `withScreen`, because two of them would mount the coach twice.
 * A story is a state, not a journey: the taps between states are in the Playwright specs.
 */
const meta = {
  title: 'Screens/AI coach',
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <FloatingButton bar={false} mirrored={false} />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The coach opened on a fresh conversation: the prompt above the composer. */
export const Empty: Story = { decorators: [withScreen({ route: 'today', chat: { replies: [] } })], play: seeEmptyChat };

/** No saved key: the pitch with Set up, and no composer. */
export const NoKey: Story = {
  decorators: [withScreen({ route: 'today', chat: { replies: [], key: false } })],
  play: coachPlay(),
};

/** A question gets a streamed answer, and nothing is written. */
export const Answer: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: [{ text: 'Your last Pull A was Tuesday 8 December, with five sets.' }] },
    }),
  ],
  play: coachPlay({ message: 'What was my last Pull A?', text: /Your last Pull A was/ }),
};

/** "62.5 for 8" is saved at once and shows as one action line with Undo. */
export const ActionLine: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: {
        replies: [{ tools: [['log_sets', { sets: [{ load: 62.5, reps: 8 }] }]] }, { text: 'Logged 62.5 kg for 8.' }],
      },
    }),
  ],
  play: coachPlay({ message: '62.5 for 8', text: 'Logged 62.5 kg for 8.', button: /^Undo .*62\.5 kg × 8$/ }),
};

/** "Same as last time" typed no numbers, so 77 kg × 7 waits on a card until the person says Log it. */
export const ConfirmCard: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: [{ tools: [['log_sets', { sets: [{ load: 77, reps: 7 }] }]] }, { text: 'Logged.' }] },
    }),
  ],
  play: coachPlay({ message: 'same as last time', card: /77 kg × 7/, button: 'Log it' }),
};

/** "The first set was 10" changes a logged set at once, with Undo. */
export const CorrectedSet: Story = {
  decorators: [
    withScreen({
      route: 'today',
      files: oneSetLogged,
      chat: {
        replies: [
          { tools: [['edit_set', { exercise: LAT_PULLDOWN, set: 1, expected: { load: 62.5, reps: 8 }, reps: 10 }]] },
          { text: 'Changed it.' },
        ],
      },
    }),
  ],
  play: coachPlay({ message: 'The first set was 10', text: 'Changed it.', button: /^Undo/ }),
};

/** "Delete the last set" waits on a red delete card. */
export const DeleteCard: Story = {
  decorators: [
    withScreen({
      route: 'today',
      files: oneSetLogged,
      chat: { replies: [{ tools: [['delete_set', { exercise: LAT_PULLDOWN, set: 1 }]] }, { text: 'Deleted it.' }] },
    }),
  ],
  play: coachPlay({ message: 'Delete the last set', card: 'Delete set 1?', button: 'Delete' }),
};

const MANY_SETS = Array.from({ length: 32 }, () => [
  'log_sets',
  { exercise: 'Cable Curl', sets: [{ load: 80, reps: 8 }] },
]) as [string, unknown][];

/** 32 writes in one message: 20 apply with their lines and the other 12 wait on one card. */
export const OverTwentyWrites: Story = {
  decorators: [withScreen({ route: 'today', chat: { replies: [{ tools: MANY_SETS }, { text: 'Done.' }] } })],
  play: coachPlay({
    message: 'Log 80 for 8, again and again',
    card: '12 more changes',
    button: 'Apply',
    timeout: 10_000,
  }),
};

const failing = (replies: { status?: number; retryAfter?: number; offline?: boolean; stopReason?: string }[]) =>
  withScreen({ route: 'today', chat: { replies } });
const ask = (text: string | RegExp, button?: string) =>
  coachPlay({ message: 'Bench 80 for 8', text, ...(button ? { button } : {}), timeout: 15_000 });

/** A key Anthropic refuses: Fix the key opens the key form. */
export const BadKey: Story = {
  decorators: [failing([{ status: 401 }])],
  play: ask("Anthropic didn't accept your API key.", 'Fix the key'),
};

/** No credit: top up, then Try again resends the message. */
export const NoCredit: Story = {
  decorators: [failing([{ status: 402 }])],
  play: ask(/out of credit/, 'Try again'),
};

/** Offline: everything else still works. */
export const Offline: Story = {
  decorators: [failing([{ offline: true }, { offline: true }, { offline: true }])],
  play: ask(/You're offline/, 'Try again'),
};

/** Claude is busy (the client retries twice first). */
export const Overloaded: Story = {
  decorators: [failing([{ status: 529 }, { status: 529 }, { status: 529 }])],
  play: ask('Claude is busy right now. Try again in a moment.', 'Try again'),
};

/** A rate limit says how long to wait (the client retries twice first). */
export const RateLimited: Story = {
  decorators: [
    failing([
      { status: 429, retryAfter: 1 },
      { status: 429, retryAfter: 1 },
      { status: 429, retryAfter: 1 },
    ]),
  ],
  play: ask(/Try again in 1 second\./, 'Try again'),
};

/** A refusal, with nothing to retry. */
export const Refused: Story = {
  decorators: [failing([{ stopReason: 'refusal' }])],
  play: ask("The AI coach can't help with that."),
};

/** A conversation that is too long offers a new one. */
export const TooLong: Story = {
  decorators: [failing([{ stopReason: 'model_context_window_exceeded' }])],
  play: ask('This conversation is too long to continue.', 'New conversation'),
};
