import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { ICON_TILE_COLOURS } from '../tokens';
import { IconTile } from '.';

/**
 * A 32 px coloured rounded square that holds an icon, at the start of a `ListRow`. The tile is decoration
 * (`aria-hidden`): the row beside it carries the name.
 */
const meta = {
  title: 'ui/IconTile',
  component: IconTile,
  tags: ['autodocs'],
  args: { color: 'blue', children: <StoryGlyph /> },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Blue: Story = {};

/** All nine colours. The glyph is white in light and near black in dark, except on yellow, which is always dark. */
export const AllColours: Story = {
  render: args => (
    <>
      {ICON_TILE_COLOURS.map(colour => (
        <IconTile key={colour} {...args} color={colour} />
      ))}
    </>
  ),
};
