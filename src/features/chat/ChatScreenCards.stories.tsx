import type { Meta, StoryObj } from '@storybook/react-vite';
import { coachPlay } from '../../../.storybook/scene/chatScreen';
import { withScreen } from '../../../.storybook/scene/screen';
import { noHistory } from '../../../.storybook/scene/screenData';
import { FloatingButton } from './FloatingButton';

/**
 * The AI coach's cards and lines for structure and the rest, one story per state, on the sample data (athlete Sam,
 * Pull A) with the clock at 2026-12-11 09:00 and a mocked Claude: the split, session and rotation cards, a bodyweight,
 * an answer link and starting a session. Each story sets up its own `withScreen`, because two of them would mount
 * the coach twice.
 */
const meta = {
  title: 'Screens/AI coach cards',
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <FloatingButton bar={false} mirrored={false} />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const SPLIT_LIFT = (exercise: string) => ({ exercise, sets: 3, reps: { min: 8, max: 12 }, load: 40 });
const SIX_SESSIONS = Array.from({ length: 6 }, (_, i) => ({
  name: `Day ${i + 1}`,
  exercises: ['Barbell Bench Press', 'Barbell Row', 'Cable Curl'].map(SPLIT_LIFT),
}));

/** "Build me a six day split" waits on a card listing every session and the rotation, with Start this split. */
export const SplitCard: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: {
        replies: [
          {
            tools: [
              [
                'create_split',
                { name: 'Six day grind', rotation: SIX_SESSIONS.map(s => s.name), sessions: SIX_SESSIONS },
              ],
            ],
          },
          { text: 'Started.' },
        ],
      },
    }),
  ],
  play: coachPlay({
    message: 'build me a six day split',
    card: 'Start the split “Six day grind”?',
    button: 'Start this split',
  }),
};

/** A session edit shows its − and + lines and waits on Apply. */
export const SessionEditCard: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: {
        replies: [
          {
            tools: [
              [
                'upsert_session',
                {
                  session: 'Pull A',
                  name: 'Pull A',
                  exercises: [
                    {
                      exercise: 'Underhand Lat Pulldown',
                      sets: 3,
                      reps: { min: 6, max: 10 },
                      rpe: '10',
                      notes: 'Set 3 after 30 s rest',
                    },
                    { exercise: 'Cable Curl', sets: 3, reps: { min: 8, max: 10 }, rpe: '9', notes: 'Flat bar' },
                  ],
                },
              ],
            ],
          },
          { text: 'Changed it.' },
        ],
      },
    }),
  ],
  play: coachPlay({ message: 'Change my split', card: 'Change Pull A?', button: 'Apply' }),
};

/** A rotation change shows the order before and after and waits on Apply. */
export const RotationCard: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: [{ tools: [['set_rotation', { sessions: ['Push A', 'Pull A'] }]] }, { text: 'Left it.' }] },
    }),
  ],
  play: coachPlay({ message: 'Change my split', card: 'Change the rotation?', button: 'Apply' }),
};

/** A bodyweight typed in the message is saved at once, as an action line with Undo. */
export const Bodyweight: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: [{ tools: [['add_bodyweight', { date: '2026-12-11', value: 82.4 }]] }, { text: 'Saved.' }] },
    }),
  ],
  play: coachPlay({ message: 'Bodyweight 82.4', text: 'Saved.', button: /^Undo/ }),
};

/** An answer that points at a day shows the link as a button that opens it. */
export const AnswerLink: Story = {
  decorators: [
    withScreen({
      route: 'today',
      chat: { replies: [{ text: 'You benched 80 for 8 that day. [Open Wed 16 Dec](#/results/2026-12-16)' }] },
    }),
  ],
  play: coachPlay({ message: 'what did I bench on Wednesday', button: /^Open Wed 16 Dec/ }),
};

/** "Start my session" with today's workout not started: the coach starts the due session, shown as an action line. */
export const StartSession: Story = {
  decorators: [
    withScreen({
      route: 'today',
      files: noHistory,
      chat: { replies: [{ tools: [['start_session', {}]] }, { text: 'Started Pull A.' }] },
    }),
  ],
  play: coachPlay({ message: 'Start my session', text: 'Started Pull A.' }),
};
