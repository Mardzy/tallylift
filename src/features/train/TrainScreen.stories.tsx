import type { Meta, StoryObj } from '@storybook/react-vite';
import { withScreen } from '../../../.storybook/scene/screen';
import { oneSetLogged, sessionFinished } from '../../../.storybook/scene/screenData';
import { openSetEditor } from '../../../.storybook/scene/screenSteps';
import { WithStore } from '../../../.storybook/scene/withStore';
import { TrainScreen } from './TrainScreen';

/**
 * Train's today screen, one story per state, each on the sample data (athlete Sam, Pull A) with the clock at
 * 2026-12-11 09:00. A story is a state, not a journey: the taps that lead to it are in the Playwright specs.
 */
const meta = {
  title: 'Screens/Train',
  decorators: [withScreen({ route: 'today' })],
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <WithStore>{store => <TrainScreen store={store} />}</WithStore>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Today's session is planned and open on its first exercise, with the targets filled in. */
export const SessionStart: Story = {};

/** Set 1 of the first exercise is saved, and the entry moves on to set 2. */
export const SetLogged: Story = {
  decorators: [withScreen({ route: 'today', files: oneSetLogged })],
};

/** A logged set is reopened for editing: the entry holds its values and the button says Update. */
export const EditingASet: Story = {
  decorators: [withScreen({ route: 'today', files: oneSetLogged })],
  play: openSetEditor,
};

/** Every planned set is logged, so both exercises are done and Train says the session is complete. */
export const SessionComplete: Story = {
  decorators: [withScreen({ route: 'today', files: sessionFinished })],
};
