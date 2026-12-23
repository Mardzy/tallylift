import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp } from '../../../.storybook/scene/appScreens';
import { withScreen } from '../../../.storybook/scene/screen';

/**
 * The exercise library on the sample data (athlete Sam, kg, clock frozen at 2026-12-11): each story is the app opened
 * on one screen of it. Journeys through these screens (search, filter, archive, add) are Playwright's.
 */
const meta = {
  title: 'Screens/Library',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The list of every exercise with how often it was logged, the search box and the Filter button. */
export const List: Story = {
  decorators: [withScreen({ route: 'exercises' })],
};

/** One exercise: its facts, cues, history and progress, with Edit and Archive. */
export const Detail: Story = {
  decorators: [withScreen({ route: 'exercises/Underhand%20Lat%20Pulldown' })],
};

/** The form that adds a custom exercise, empty. */
export const AddExercise: Story = {
  decorators: [withScreen({ route: 'exercises/new' })],
};

/** The same form editing an existing exercise, filled in. */
export const EditExercise: Story = {
  decorators: [withScreen({ route: 'exercises/Underhand%20Lat%20Pulldown/edit' })],
};
