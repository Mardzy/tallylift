import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

// Proof that Storybook builds; the real component stories come in the stories issues of epic #226.
const meta = {
  title: 'ui/Button',
  component: Button,
  args: { children: 'Save', appearance: 'primary' },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { appearance: 'secondary' } };
