import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp } from '../../../.storybook/scene/appScreens';
import { withScreen } from '../../../.storybook/scene/screen';

/**
 * Splits on the sample data (athlete Sam, kg, clock frozen at 2026-12-11): each story is the app opened on one screen
 * of them. Journeys (pause, resume, edit the rotation) are Playwright's.
 */
const meta = {
  title: 'Screens/Splits',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The active split with its rotation and sessions, and Pause and End. */
export const SplitList: Story = {
  decorators: [withScreen({ route: 'splits' })],
};

/** One session opens with its exercises and their sets. */
export const Session: Story = {
  decorators: [withScreen({ route: 'splits/Pull%20A' })],
};

/** Edit split: the rotation, with a picker to add a session to it. */
export const EditSplit: Story = {
  decorators: [withScreen({ route: 'splits/~edit' })],
};

/** The form that adds a session, empty. */
export const AddSession: Story = {
  decorators: [withScreen({ route: 'splits/new' })],
};

/** The form that renames and reorders one session. */
export const EditSession: Story = {
  decorators: [withScreen({ route: 'splits/Pull%20A/edit' })],
};

/** The form for one exercise in a session: sets, reps, target RPE and notes. */
export const EditExercise: Story = {
  decorators: [withScreen({ route: 'splits/Pull%20A/slot/0-1' })],
};
