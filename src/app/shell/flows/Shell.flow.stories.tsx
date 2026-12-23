import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { shellSteps as steps } from '../../../../.storybook/flow/shell.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * The app shell, on the sample data (athlete Sam) at the Storybook viewport (1280 px, so a sidebar): the navigation,
 * Results, a More screen, Settings, and the browser's Back. Each story replays the steps before it, so a navigation
 * bug reproduces in one command: `pnpm stories:run flows-shell--<story>`.
 */
const meta = {
  title: 'Flows/Shell',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'today' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The sidebar lists Train, Results and every More screen, with the current one marked. */
export const SeeTheNavigation: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the navigation'),
};

/** Results opens and is marked current. */
export const OpenResults: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open Results'),
};

/** A More screen opens from the sidebar. */
export const OpenAMoreScreen: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open a More screen'),
};

/** Settings opens from the sidebar. */
export const OpenSettings: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open Settings'),
};

/** The browser's Back walks to the screen before. */
export const GoBack: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'go back'),
};
