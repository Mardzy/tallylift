import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { resultsSteps as steps } from '../../../../.storybook/flow/results.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * Results, on the sample data (athlete Sam; Pull A done on 2026-12-08, planned for 2026-12-11 and not done): the
 * list, a done day, editing one of its sets, the day that was not done, and the weekly review. Each story replays the
 * steps before it, so a Results bug reproduces in one command: `pnpm stories:run flows-results--<story>`.
 */
const meta = {
  title: 'Flows/Results',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'history' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Results lists the weekly review, then the days newest first under their month. */
export const SeeTheList: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the list'),
};

/** A done day opens with its sets, under Results. */
export const OpenADoneDay: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open a done day'),
};

/** Set 3 of the done day is edited, from 7 reps to 9. */
export const EditASet: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit a set'),
};

/** The planned day with no sets says Not done, and Log it now opens it. */
export const OpenADayNotDone: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open a day not done'),
};

/** The weekly review opens read-only, with its lifts and the decisions on its proposals. */
export const OpenTheWeeklyReview: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open the weekly review'),
};
