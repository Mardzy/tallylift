import type { Meta, StoryObj } from '@storybook/react-vite';
import { ConfirmDialog } from './ConfirmDialog';

const meta = {
  title: 'ui/ConfirmDialog',
  component: ConfirmDialog,
  tags: ['autodocs'],
  args: {
    open: true,
    title: 'Confirm title',
    text: 'This says what will happen when the confirm button is pressed.',
    cancelLabel: 'Cancel',
    confirmLabel: 'Confirm',
    onConfirm: () => undefined,
    onCancel: () => undefined,
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The confirm button is the accent fill. */
export const Plain: Story = {};

/** For something that can't be undone: a danger icon and outline on the confirm button, never the accent fill. */
export const Danger: Story = { args: { danger: true, confirmLabel: 'Delete' } };

/** Left-handed mode mirrors the buttons. */
export const Mirrored: Story = { args: { mirrored: true } };

export const Closed: Story = { args: { open: false } };
