import type { Meta, StoryObj } from '@storybook/react-vite';
import { withScreen } from '../../../.storybook/scene/screen';
import { WithStore } from '../../../.storybook/scene/withStore';
import { CalendarScreen } from './CalendarScreen';

/** Train's calendar on the sample data (athlete Sam), with the clock at 2026-12-11 09:00. */
const meta = {
  title: 'Screens/Train calendar',
  decorators: [withScreen({ route: 'today/calendar' })],
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <WithStore>{store => <CalendarScreen store={store} back="#/today" />}</WithStore>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** This month, with today selected and its planned session under it. */
export const ThisMonth: Story = {};
