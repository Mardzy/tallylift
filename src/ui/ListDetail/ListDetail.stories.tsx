import { Body1 } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ListDetail } from '.';

/**
 * A list and its detail: one at a time under 1024 px, side by side from 1024 px (list pane 360 px, detail at most
 * 960 px). Used by Results, Exercises, Splits and Train. Resize with the toolbar's viewport to see both layouts.
 */
const text = { list: 'The list', detail: 'The detail' };

const meta = {
  title: 'ui/ListDetail',
  component: ListDetail,
  tags: ['autodocs'],
  args: {
    showDetail: false,
    list: <Body1>{text.list}</Body1>,
    detail: <Body1>{text.detail}</Body1>,
  },
} satisfies Meta<typeof ListDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Under 1024 px: only the list. */
export const ShowingList: Story = {};

/** Under 1024 px: only the detail. */
export const ShowingDetail: Story = { args: { showDetail: true } };

/** Left-handed mode: the list sits on the right (from 1024 px). */
export const Mirrored: Story = { args: { mirrored: true } };
