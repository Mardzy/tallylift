import type { Meta, StoryObj } from '@storybook/react-vite';
import { SectionHeader } from '.';

/**
 * A heading (`Subtitle1` in Barlow Condensed bold, 20/28, `colorNeutralForeground1`) above a group of rows. Used in lists, Settings
 * and Profile, usually as the `header` of a `ListGroup`.
 */
const meta = {
  title: 'ui/SectionHeader',
  component: SectionHeader,
  tags: ['autodocs'],
  args: { children: 'Section' },
} satisfies Meta<typeof SectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Level 2 by default: the page title is the h1. */
export const Default: Story = {};

/** Inside a section that already has an h2. */
export const Level3: Story = { args: { level: 3 } };
