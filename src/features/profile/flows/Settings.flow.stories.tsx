import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { settingsSteps as steps } from '../../../../.storybook/flow/settings.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * Settings, on the sample data (athlete Sam): theme, left-handed mode, units, Export, Reset and Stop. Each story
 * replays the steps before it, so a Settings bug reproduces in one command:
 * `pnpm stories:run flows-settings--<story>`.
 */
const meta = {
  title: 'Flows/Settings',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'more/settings' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Appearance, Units, Data and About on the sample data, where Reset and Stop replace the folder row. */
export const SeeTheSettings: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the settings'),
};

/** Dark repaints the app at once, and Light brings it back. */
export const ChangeTheTheme: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'change the theme'),
};

/** The switch mirrors the app for the left thumb, and turning it off puts it back. */
export const TurnOnLeftHandedMode: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'turn on left-handed mode'),
};

/** Imperial is chosen and Metric is not. */
export const SwitchToImperialUnits: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'switch to imperial units'),
};

/** In imperial the profile asks for height in feet and inches and shows it that way. */
export const EnterAHeightInFeetAndInches: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'enter a height in feet and inches'),
};

/** Export my data saves one zip and says its name. */
export const ExportMyData: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'export my data'),
};

/** Reset asks first; Cancel changes nothing, and confirming puts the sample days back. */
export const ResetTheSampleData: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'reset the sample data'),
};

/** Stop asks first, then the welcome screen opens. */
export const StopUsingTheSampleData: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'stop using the sample data'),
};
