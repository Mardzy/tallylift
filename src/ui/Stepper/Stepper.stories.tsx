import type { Meta, StoryObj } from '@storybook/react-vite';
import * as React from 'react';
import { StoryGlyph } from '../StoryGlyph';
import { Stepper } from './Stepper';

/** The component is controlled: the story holds the value so the buttons and typing show their result. */
function ControlledStepper(args: React.ComponentProps<typeof Stepper>) {
  const [value, setValue] = React.useState(args.value);
  return <Stepper {...args} value={value} onChange={setValue} />;
}

const meta = {
  title: 'ui/Stepper',
  component: Stepper,
  tags: ['autodocs'],
  args: {
    label: 'Weight',
    value: 60,
    onChange: () => undefined,
    decreaseLabel: 'Less weight',
    increaseLabel: 'More weight',
    decreaseIcon: <StoryGlyph kind="minus" />,
    increaseIcon: <StoryGlyph kind="plus" />,
    step: 2.5,
    min: 0,
  },
  argTypes: { decreaseIcon: { control: false }, increaseIcon: { control: false } },
  render: args => <ControlledStepper {...args} />,
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A typed number with a 48 px minus and plus either side. A comma works as the decimal point. */
export const Default: Story = {};
/** At the minimum the minus is disabled; at the maximum, the plus. */
export const AtMinimum: Story = { args: { value: 0 } };
export const AtMaximum: Story = { args: { value: 100, max: 100 } };
/** Left-handed mode: the buttons swap sides. */
export const Mirrored: Story = { args: { mirrored: true } };
/** A whole-number step, as for reps. */
export const WholeSteps: Story = {
  args: { label: 'Reps', value: 8, step: 1, decreaseLabel: 'Fewer', increaseLabel: 'More' },
};
