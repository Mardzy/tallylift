import type { Meta, StoryObj } from '@storybook/react-vite';
import { withScreen } from '../../../.storybook/scene/screen';
import { Shell } from './Shell';

/**
 * The app's menu (a bottom bar, a rail or a sidebar, by width) and the AI button, around Train. The screen stories
 * leave both out.
 */
const meta = {
  title: 'Screens/Menu',
  decorators: [withScreen({ route: 'today' })],
  parameters: { layout: 'fullscreen', docs: { disable: true } },
  tags: ['!autodocs'],
  render: () => <Shell />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Pick a viewport in the toolbar to see the other shapes. */
export const Menu: Story = {};
