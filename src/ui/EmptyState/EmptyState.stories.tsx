import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';
import { EmptyState } from './EmptyState';

// Plain story text, in one place: lint keeps literals out of JSX.
const text = { action: 'Do the next thing' };

const meta = {
  title: 'ui/EmptyState',
  component: EmptyState,
  tags: ['autodocs'],
  args: {
    title: 'Nothing here yet',
    text: 'Say what the list will hold and what to do next.',
    action: <Button appearance="primary">{text.action}</Button>,
    icon: (
      <svg viewBox="0 0 16 16" width="1em" height="1em" focusable="false">
        <path d="M3 5v6M6 3v10M10 3v10M13 5v6M6 8h4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {};
export const WithoutIcon: Story = { args: { icon: null } };
export const WithoutText: Story = { args: { text: '' } };
export const WithoutAction: Story = { args: { action: null } };
export const TitleOnly: Story = { args: { icon: null, text: '', action: null } };
