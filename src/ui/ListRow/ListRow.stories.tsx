import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { IconTile } from '../IconTile';
import { ListGroup } from '../ListGroup';
import { ListRow } from '.';

/**
 * One row of a `ListGroup`: optional tile, title (`Body1`), secondary text (`Caption1`) and trailing value, at
 * least 48 px tall. A chevron shows only when the row navigates or acts (`href` or `onClick`). Dividers inset from the tile.
 * Used on More, Settings, Splits, Exercises, Results and Profile.
 */
const meta = {
  title: 'ui/ListRow',
  component: ListRow,
  tags: ['autodocs'],
  args: { title: 'Row title' },
  decorators: [
    Story => (
      <ListGroup>
        <Story />
      </ListGroup>
    ),
  ],
} satisfies Meta<typeof ListRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Plain content: no link, no chevron. */
export const Plain: Story = { args: { trailing: '3' } };

/** A link named by its title and secondary text (everything it shows), with a chevron. */
export const Linked: Story = { args: { secondary: 'Secondary text', href: '#' } };

/** A button row: it does something instead of going somewhere, so it takes `onClick` rather than `href`. Same look as a link. */
export const Action: Story = { args: { secondary: 'Secondary text', onClick: () => undefined } };

/** An action that can't be used yet: dimmed, no chevron, its secondary text says why. */
export const ActionDisabled: Story = {
  args: { secondary: 'Coming soon.', onClick: () => undefined, disabled: true },
};

export const WithTile: Story = {
  args: {
    secondary: 'Secondary text',
    href: '#',
    tile: (
      <IconTile color="blue">
        <StoryGlyph />
      </IconTile>
    ),
  },
};

export const WithTrailingValue: Story = { args: { href: '#', trailing: 'Value' } };

/** Left-handed mode: the row reads from the right. */
export const Mirrored: Story = {
  args: {
    mirrored: true,
    secondary: 'Secondary text',
    href: '#',
    tile: (
      <IconTile color="yellow">
        <StoryGlyph />
      </IconTile>
    ),
  },
};
