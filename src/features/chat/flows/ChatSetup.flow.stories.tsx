import type { Meta, StoryObj } from '@storybook/react-vite';
import { chatSetupSteps as steps } from '../../../../.storybook/flow/chat.steps';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { replay } from '../../../../.storybook/flow/steps';
import { withChatParameters } from '../../../../.storybook/flow/withChatMock';

/**
 * Setting up the AI coach, on the sample data with no saved key: the pitch, About, and the key form. The key check
 * itself calls Anthropic, so these stories stop before it. Reproduce one with `pnpm stories:run flows-ai-coach-setup--<story>`.
 */
const meta = {
  title: 'Flows/AI coach setup',
  decorators: flowDecoratorsWith(withChatParameters),
  parameters: { ...flowParameters, flow: { route: 'history' }, chat: { replies: [], key: false } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** With no key the drawer shows the pitch and no composer. */
export const SeeThePitch: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the pitch'),
};

/** Set up the AI coach opens About: what it does, and what the person pays for. */
export const ReadAboutIt: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'read about it'),
};

/** Get started opens the key form. */
export const OpenTheKeyForm: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open the key form'),
};
