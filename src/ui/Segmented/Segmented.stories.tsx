import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { Segmented } from './Segmented';

const options = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
] as const;

/** The component is controlled: the story holds the value so a click shows its result. */
function ControlledSegmented(args: React.ComponentProps<typeof Segmented>) {
  const [value, setValue] = React.useState(args.value);
  return <Segmented {...args} value={value} onChange={setValue} />;
}

const meta = {
  title: 'ui/Segmented',
  component: Segmented,
  tags: ['autodocs'],
  args: { label: 'Theme', options, value: 'light', onChange: () => undefined },
  argTypes: { options: { control: false } },
  render: args => <ControlledSegmented {...args} />,
} satisfies Meta<typeof Segmented>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One option chosen, filled with the inverted colours. Arrow keys move and select; Tab reaches the chosen one only. */
export const Chosen: Story = {};
/** Nothing chosen: Tab reaches the first option. */
export const NoneChosen: Story = { args: { value: '' as never } };
/** More options than fit one line wrap to the next. Use the phone viewport. */
export const Wrapping: Story = {
  args: {
    options: [
      { value: 'a', label: 'Strength' },
      { value: 'b', label: 'Hypertrophy' },
      { value: 'c', label: 'Endurance' },
      { value: 'd', label: 'Mobility' },
    ],
    value: 'a',
  },
  globals: { viewport: { value: 'phone-portrait' } },
};
