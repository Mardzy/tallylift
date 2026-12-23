import type { Meta, StoryObj } from '@storybook/react-vite';
import { flowDecorators, flowParameters } from '../../../../.storybook/flow/decorators';
import { librarySteps as steps } from '../../../../.storybook/flow/library.steps';
import { replay } from '../../../../.storybook/flow/steps';

/**
 * The exercise library, on the sample data (athlete Sam): the list, search, the Filter sheet and its tag, an exercise,
 * archiving it with Undo, and adding one. Each story replays the steps before it, so a library bug reproduces in one
 * command: `pnpm stories:run flows-exercises-library--<story>`.
 */
const meta = {
  title: 'Flows/Exercises library',
  decorators: flowDecorators,
  parameters: { ...flowParameters, flow: { route: 'exercises' } },
  tags: ['!autodocs'],
  render: () => <></>,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** The library lists every exercise with how often it was logged, and says how many are shown. */
export const SeeTheList: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'see the list'),
};

/** Typing in the search box narrows the list to the exercises that match. */
export const Search: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'search'),
};

/** The Filter sheet picks a value, shows the result count, and the choice stays as a dismissible tag. */
export const Filter: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'filter'),
};

/** An exercise opens with its details, history and the Archive button. */
export const OpenAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'open an exercise'),
};

/** Archive asks first, then the exercise is hidden and the page offers Restore. */
export const ArchiveIt: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'archive it'),
};

/** Undo on the toast writes the exercise back as it was. */
export const UndoTheArchive: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'undo the archive'),
};

/** Add exercise saves a new custom exercise, and it is found in the list. */
export const AddAnExercise: Story = {
  play: ({ canvasElement }) => replay(canvasElement, steps, 'add an exercise'),
};
