import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecoratorsWith, flowParameters } from '../../../../.storybook/flow/decorators';
import { withLongHistory } from '../../../../.storybook/flow/longHistory';
import { resultsHistorySteps as steps } from '../../../../.storybook/flow/resultsHistory.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * Results on a long history (the sample data plus about a year of made-up days and reviews): the newest three months
 * and four reviews first, then Show earlier adds three months or four reviews at a time. Each story replays the steps
 * before it: `pnpm stories:run flows-results-long-history--<story>`.
 */
const meta = {
  title: 'Flows/Results long history',
  decorators: flowDecoratorsWith(withLongHistory),
  parameters: { ...flowParameters, flow: { route: 'history' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Only the newest three months are drawn, and the count says how many exist. */
export const SeeTheNewestThreeMonths: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the newest three months'),
};

/** Show earlier months adds three more. */
export const ShowEarlierMonths: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'show earlier months'),
};

/** Pressing Show earlier months until the button goes draws the oldest month. */
export const ShowTheOldestMonth: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'show the oldest month'),
};

/** Four reviews are drawn first, and Show earlier reviews adds four more. */
export const ShowEarlierReviews: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'show earlier reviews'),
};
