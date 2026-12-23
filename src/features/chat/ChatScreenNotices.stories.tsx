import type { Meta, StoryObj } from '@storybook/react-vite';
import { coachPlay } from '../../../.storybook/scene/chatScreen';
import { withScreen } from '../../../.storybook/scene/screen';
import { oneSetLogged } from '../../../.storybook/scene/screenData';
import { FloatingButton } from './FloatingButton';

const LAT_PULLDOWN = 'Underhand Lat Pulldown';

/**
 * The AI coach's remaining notices, one story per state, on the sample data (athlete Sam, Pull A) with the clock at
 * 2026-12-11 09:00 and a mocked Claude: an unknown error, the step limit, a stale log and a command that finds nothing. Each
 * story sets up its own `withScreen`, because two of them would mount the coach twice.
 */
const meta = {
  title: 'Screens/AI coach notices',
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <FloatingButton bar={false} mirrored={false} />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const failing = (replies: { status?: number }[]) => withScreen({ route: 'today', chat: { replies } });
const ask = (text: string | RegExp, button?: string) =>
  coachPlay({ message: 'Bench 80 for 8', text, ...(button ? { button } : {}), timeout: 15_000 });

/** A request Claude can't read: it says something went wrong and nothing was half written. */
export const Unknown: Story = {
  decorators: [failing([{ status: 400 }])],
  play: ask('Something went wrong talking to Claude, and nothing was half written.', 'Try again'),
};

/** Claude is cut off after 12 tool calls in a row: the coach says so and asks what is still to do. */
export const StepLimit: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: Array.from({ length: 12 }, () => ({ tools: [['get_today', {}]] as [string, unknown][] })) },
    }),
  ],
  play: coachPlay({
    message: 'Look at everything',
    text: "The AI coach stopped after too many steps. Say what's still to do and it will carry on.",
    timeout: 15_000,
  }),
};

/** A change to a set that moved on is refused: the notice says it was not written, with Try again. */
export const Stale: Story = {
  decorators: [
    withScreen({
      route: 'today',
      files: oneSetLogged,
      chat: {
        replies: [
          { tools: [['edit_set', { exercise: LAT_PULLDOWN, set: 1, expected: { load: 99, reps: 8 }, load: 80 }]] },
          { text: 'It changed elsewhere.' },
        ],
      },
    }),
  ],
  play: coachPlay({
    message: 'Make set 1 80',
    text: /Your log changed on another device/,
    button: 'Try again',
  }),
};

/** A command that finds nothing: the notice says nothing was written and offers the names it found. */
export const NotFound: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: {
        replies: [
          { tools: [['log_sets', { date: '2026-12-08', sets: [{ load: 80, reps: 8 }] }]] },
          { text: 'Which one did you mean?' },
        ],
      },
    }),
  ],
  play: coachPlay({ message: '80 for 8 last Tuesday', text: /that change was not written/ }),
};
