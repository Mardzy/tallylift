import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../StoryGlyph';
import { Button } from './Button';

const meta = {
  title: 'ui/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Save' },
  argTypes: {
    appearance: { control: 'radio', options: ['secondary', 'primary', 'outline', 'subtle', 'transparent'] },
    size: { control: 'radio', options: ['small', 'medium', 'large'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The appearance for the one main action: it differs from the others by colour only. */
export const Primary: Story = { args: { appearance: 'primary', children: 'Primary' } };
/** No appearance given: Fluent's default, for actions next to the primary one. */
export const Default: Story = { args: { children: 'Default' } };
export const Outline: Story = { args: { appearance: 'outline', children: 'Outline' } };
export const Subtle: Story = { args: { appearance: 'subtle', children: 'Subtle' } };
export const Transparent: Story = { args: { appearance: 'transparent', children: 'Transparent' } };
/** Fluent's small size, still 48 px tall: every button has one height. */
export const Small: Story = { args: { size: 'small', children: 'Small, still 48 px' } };
/** Fluent's large size, still 48 px tall. */
export const Large: Story = { args: { size: 'large', children: 'Large, still 48 px' } };
export const Disabled: Story = { args: { appearance: 'primary', disabled: true, children: 'Disabled' } };
/** Icon-only buttons are 48 x 48 and must have an `aria-label`, because the type refuses them without one. */
export const IconOnly: Story = {
  args: { children: undefined, icon: <StoryGlyph />, 'aria-label': 'Add' },
};
