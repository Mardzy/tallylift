import { Caption1 } from '@fluentui/react-components';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { ICON_TILE_COLOURS } from '../tokens';
import { IconTile } from '.';
import { useIconTileStoryStyles } from './useIconTileStoryStyles.styles';

/**
 * A 32 px tile that holds an icon, at the start of a `ListRow`: a coloured rounded square that names a session or a kind
 * of row, or the soft accent circle of a menu row. The tile is decoration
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

/** The soft accent circle, used for the menu rows on More. */
export const Accent: Story = { args: { color: 'accent' } };

/** All nine colours. The glyph is white in light and near black in dark, except on yellow, which is always dark. */
export const AllColours: Story = {
  render: function Render(args) {
    const classes = useIconTileStoryStyles();
    return (
      <ul className={classes.list}>
        {ICON_TILE_COLOURS.map(colour => (
          <li key={colour} className={classes.item}>
            <IconTile {...args} color={colour} />
            <Caption1 block>{colour}</Caption1>
          </li>
        ))}
      </ul>
    );
  },
};
