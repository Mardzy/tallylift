import { Body1 } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';
import { Sheet } from './Sheet';

// Plain story text, in one place: lint keeps literals out of JSX.
const text = {
  body: 'Anything can go here. What is typed in it survives a resize across 600 px.',
  cancel: 'Cancel',
  done: 'Done',
};

const meta = {
  title: 'ui/Sheet',
  component: Sheet,
  tags: ['autodocs'],
  args: {
    open: true,
    onOpenChange: () => undefined,
    title: 'Sheet title',
    children: <Body1>{text.body}</Body1>,
    actions: {
      secondary: <Button>{text.cancel}</Button>,
      primary: <Button appearance="primary">{text.done}</Button>,
    },
  },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Under 600 px: a bottom sheet, 16 px top radius, `shadow16`, at most 95dvh tall. */
export const BottomSheet: Story = { globals: { viewport: { value: 'phone', isRotated: false } } };

/** From 600 px: a centred dialog with the same title, content and sticky buttons. */
export const Dialog: Story = { globals: { viewport: { value: 'laptop', isRotated: false } } };

/** Left-handed mode mirrors the buttons. */
export const Mirrored: Story = {
  args: { mirrored: true },
  globals: { viewport: { value: 'phone', isRotated: false } },
};

/** Closed, nothing is rendered (so there is nothing to screenshot). */
export const Closed: Story = { args: { open: false }, tags: ['!visual'] };
