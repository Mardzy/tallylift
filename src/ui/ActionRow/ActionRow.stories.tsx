import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';
import { StoryScroll } from '../StoryScroll';
import { ActionRow } from './ActionRow';

const cancelLabel = 'Cancel';
const saveLabel = 'Save';
const longLabel = 'Save this change to every item in the list';
const cancel = <Button>{cancelLabel}</Button>;
const save = <Button appearance="primary">{saveLabel}</Button>;

const meta = {
  title: 'ui/ActionRow',
  component: ActionRow,
  tags: ['autodocs'],
  args: { primary: save, secondary: cancel },
  argTypes: { primary: { control: false }, secondary: { control: false } },
} satisfies Meta<typeof ActionRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A secondary and a primary button, 12 px apart, 20 px below the content above. */
export const TwoButtons: Story = {};
/** A label too long for one line wraps instead of truncating. */
export const LongLabel: Story = {
  args: {
    secondary: undefined,
    primary: <Button appearance="primary">{longLabel}</Button>,
  },
};
/** Left-handed mode: the row mirrors. */
export const Mirrored: Story = { args: { mirrored: true } };
/** Sticks to the bottom of its scroll container, for sheets and dialogs. */
export const Sticky: Story = {
  args: { sticky: true },
  decorators: [Story => <StoryScroll>{Story()}</StoryScroll>],
};
/** Under 420 px the primary is full width and the secondary drops beneath it as a text button. Use the phone viewport. */
export const Stacked: Story = { globals: { viewport: { value: 'phone' } } };
/** The primary is read first and the secondary after it. Under 420 px they stack top to bottom in that same order. Use the phone viewport. */
export const SecondaryAfterStacked: Story = {
  args: { secondaryAfter: true },
  globals: { viewport: { value: 'phone' } },
};
/** Left-handed mode with the secondary read after the primary: the row mirrors, the reading order stays the same. */
export const SecondaryAfterMirrored: Story = { args: { secondaryAfter: true, mirrored: true } };
