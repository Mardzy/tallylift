import type { Meta, StoryObj } from '@storybook/react-vite';
import { withScreen } from '../../../.storybook/scene/screen';
import { noHistory } from '../../../.storybook/scene/screenData';
import { WithStore } from '../../../.storybook/scene/withStore';
import { ProgressContainer } from './ProgressContainer';
import { ResultsContainer } from './ResultsContainer';
import { ReviewContainer } from './ReviewContainer';

/** Results' day slot, empty: a past day is Train's screen. */
const noDay = () => null;

/**
 * Results, one story per state, on the sample data (athlete Sam; Pull A done on 2026-12-08, planned for 2026-12-11 and
 * not done, one weekly review) with the clock at 2026-12-11 09:00. The day slot is left empty: a past day is Train's
 * screen, which has its own stories.
 */
const meta = {
  title: 'Screens/Results',
  decorators: [withScreen({ route: 'history' })],
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => (
    <WithStore>{store => <ResultsContainer store={store} day={null} back={null} renderDay={noDay} />}</WithStore>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** No day is logged and no review exists, so Results says there is nothing yet. */
export const Empty: Story = {
  decorators: [withScreen({ route: 'history', files: noHistory })],
};

/** The weekly review, then the days newest first under their month: one done, one planned and not done. */
export const WithDays: Story = {};

/** A year of history: only the newest three months and four reviews are drawn, and Show earlier adds more. */
export const LongHistory: Story = {
  decorators: [withScreen({ route: 'history', longHistory: true })],
};

/** The weekly review opens read-only, with its lifts and the decisions on its proposals. */
export const Review: Story = {
  decorators: [withScreen({ route: 'history/review/2026-W50' })],
  render: () => <WithStore>{store => <ReviewContainer store={store} id="2026-W50" />}</WithStore>,
};

/** Every exercise's heaviest set and best estimated 1RM. */
export const Records: Story = {
  decorators: [withScreen({ route: 'history/records' })],
  render: () => <WithStore>{store => <ProgressContainer store={store} view="records" />}</WithStore>,
};

/** Sets per muscle, week by week. */
export const WeeklySets: Story = {
  decorators: [withScreen({ route: 'history/volume' })],
  render: () => <WithStore>{store => <ProgressContainer store={store} view="volume" />}</WithStore>,
};
