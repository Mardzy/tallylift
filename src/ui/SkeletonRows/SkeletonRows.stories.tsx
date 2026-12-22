import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkeletonRows } from './SkeletonRows';

const meta = {
  title: 'ui/SkeletonRows',
  component: SkeletonRows,
  tags: ['autodocs'],
  args: { count: 3, label: 'Loading' },
} satisfies Meta<typeof SkeletonRows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThreeRows: Story = {};
export const OneRow: Story = { args: { count: 1 } };
export const SixRows: Story = { args: { count: 6 } };
