import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { profileSteps as steps } from '../../../../.storybook/flow/profile.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * Profile, on the sample data (athlete Sam, who has no profile yet): the empty profile, the edit form and its
 * validation, bodyweight and measurement entries, and delete with Undo. Each story replays the steps before it, so a
 * Profile bug reproduces in one command: `pnpm stories:run flows-profile--<story>`.
 */
const meta = {
  title: 'Flows/Profile',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'profile' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The profile with nothing saved: About you, Bodyweight and Measurements, each with its Add. */
export const SeeTheProfile: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the profile'),
};

/** A date that is not real, then one in the future, each refused with a message. */
export const FixADateOfBirth: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'fix a date of birth'),
};

/** A valid date of birth, a height and goals are saved and About you shows them. */
export const EditTheProfile: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit the profile'),
};

/** A weight that is too low is refused; a real one lists under Bodyweight. */
export const AddBodyweight: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'add bodyweight'),
};

/** An entry's pencil opens it, and the new weight replaces the old. */
export const EditABodyweightEntry: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'edit a bodyweight entry'),
};

/** An empty form is refused; a waist and a chest are listed under Measurements. */
export const AddMeasurements: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'add measurements'),
};

/** Delete asks first, and Undo in the toast puts the entry back. */
export const DeleteAnEntryAndUndo: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'delete an entry and undo'),
};
