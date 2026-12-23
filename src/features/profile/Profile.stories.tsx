import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderApp } from '../../../.storybook/scene/appScreens';
import { filledProfile } from '../../../.storybook/scene/profileData';
import { refuseBadBirthDate, refuseLowWeight } from '../../../.storybook/scene/profileSteps';
import { withScreen } from '../../../.storybook/scene/screen';
import { openDialogFrom } from '../../../.storybook/scene/screenSteps';

/**
 * Profile and its forms on the sample data (athlete Sam, kg, clock frozen at 2026-12-11): each story is the app opened
 * on one screen or state. Sam has no profile until a story fills one in. Journeys (edit, add, delete and undo) are
 * Playwright's.
 */
const meta = {
  title: 'Screens/Profile',
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  render: renderApp,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Nothing saved yet: About you, Bodyweight and Measurements are empty, each with its Add. */
export const Empty: Story = {
  decorators: [withScreen({ route: 'profile' })],
};

/** A saved profile: age from the birth date, height, goals, and dated bodyweight and measurement entries. */
export const Filled: Story = {
  decorators: [withScreen({ route: 'profile', files: filledProfile })],
};

/** Deleting a bodyweight entry asks first; the entry is removed only when confirmed. */
export const DeleteBodyweightAsks: Story = {
  decorators: [withScreen({ route: 'profile', files: filledProfile })],
  play: openDialogFrom("Delete Dec. 4 '26", "Delete Dec. 4 '26?"),
};

/** The edit form with nothing saved: date of birth, height and goals, empty. */
export const EditEmpty: Story = {
  decorators: [withScreen({ route: 'profile/edit' })],
};

/** The same form holding the saved profile, with the age worked out from the date of birth. */
export const EditFilled: Story = {
  decorators: [withScreen({ route: 'profile/edit', files: filledProfile })],
};

/** A date of birth that is not a real date is refused with a message under the field. */
export const EditRefusesBadDate: Story = {
  decorators: [withScreen({ route: 'profile/edit' })],
  play: refuseBadBirthDate,
};

/** The form that adds a bodyweight entry, dated today. */
export const AddBodyweight: Story = {
  decorators: [withScreen({ route: 'profile/weight/new' })],
};

/** The same form editing a saved entry. */
export const EditBodyweight: Story = {
  decorators: [withScreen({ route: 'profile/weight/2026-12-04', files: filledProfile })],
};

/** A weight that is too low is refused with a message. */
export const BodyweightRefusesLowWeight: Story = {
  decorators: [withScreen({ route: 'profile/weight/new' })],
  play: refuseLowWeight,
};

/** The form that adds body measurements: every field is optional. */
export const AddMeasurements: Story = {
  decorators: [withScreen({ route: 'profile/measurements/new' })],
};

/** The same form editing a saved day. */
export const EditMeasurements: Story = {
  decorators: [withScreen({ route: 'profile/measurements/2026-12-04', files: filledProfile })],
};
