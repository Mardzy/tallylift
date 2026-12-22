import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { IconTile } from '../IconTile';
import { ListGroup } from '../ListGroup';
import { ListRow } from '.';

/**
 * One row of a `ListGroup`: optional tile, title (`Body1`), secondary text (`Caption1`) and trailing value, at
 * least 48 px tall. A chevron shows only when the row navigates. Dividers inset from the tile.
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

/** A link named by its title, with a chevron. */
export const Linked: Story = { args: { secondary: 'Secondary text', href: '#' } };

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

/** The row open beside the list, in list and detail. */
export const Current: Story = { args: { secondary: 'Secondary text', href: '#', current: true } };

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
