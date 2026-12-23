import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp } from '../../../.storybook/scene/appScreens';
import { withScreen } from '../../../.storybook/scene/screen';
import { openDialogFrom } from '../../../.storybook/scene/screenSteps';

/**
 * Settings on the sample data (athlete Sam, kg, clock frozen at 2026-12-11): each story is the app opened on Settings
 * or one of its questions. Theme and left-handed mode are the toolbar's, so any story shows them. Journeys (change a
 * setting, reset, export) are Playwright's.
 */
const meta = {
  title: 'Screens/Settings',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
  decorators: [withScreen({ route: 'more/settings' })],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Appearance, units and data on the sample data: Reset and Stop using sample data, and the About row. */
export const Default: Story = {};

/** Reset sample data asks first; the sample days are put back only when confirmed. */
export const ResetSampleAsks: Story = {
  play: openDialogFrom('Reset sample data', 'Reset sample data?'),
};

/** Stop using sample data asks first; it opens the welcome screen only when confirmed. */
export const StopSampleAsks: Story = {
  play: openDialogFrom('Stop using sample data', 'Stop using sample data?'),
};
