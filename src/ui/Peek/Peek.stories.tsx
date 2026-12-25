import { Body1 } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Peek } from './Peek';

// Plain story text, in one place: lint keeps literals out of JSX.
const text = {
  body: 'Whatever the person wanted a look at. The screen behind it keeps its state.',
  title: 'Peek title',
  close: 'Close',
};

/**
 * A look at something over the current screen, with no navigation. A bottom sheet under 600 px, a centred dialog from
 * 600 px. Closes with the X, a swipe down from the top or left, Escape, a tap outside, or the system Back.
 */
const meta = {
  title: 'ui/Peek',
  component: Peek,
  tags: ['autodocs'],
  args: {
    open: true,
    onOpenChange: () => undefined,
    title: text.title,
    closeLabel: text.close,
    children: <Body1>{text.body}</Body1>,
  },
} satisfies Meta<typeof Peek>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Under 600 px: a bottom sheet with the X at the end of its header. */
export const BottomSheet: Story = { globals: { viewport: { value: 'phone', isRotated: false } } };

/** From 600 px: a centred dialog. */
export const Dialog: Story = { globals: { viewport: { value: 'laptop', isRotated: false } } };

/** Left-handed mode puts the X on the left. */
export const Mirrored: Story = {
  args: { mirrored: true },
  globals: { viewport: { value: 'phone', isRotated: false } },
};
