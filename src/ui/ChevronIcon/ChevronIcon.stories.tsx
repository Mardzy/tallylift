import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronIcon } from './ChevronIcon';

const meta = {
  title: 'ui/ChevronIcon',
  component: ChevronIcon,
  tags: ['autodocs'],
  args: { direction: 'right' },
} satisfies Meta<typeof ChevronIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Shown at the end of a row that navigates. */
export const Right: Story = {};

/** Shown on a Back control. */
export const Left: Story = { args: { direction: 'left' } };
