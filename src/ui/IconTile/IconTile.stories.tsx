import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { IconTile } from '.';

/**
 * A 32 px soft accent circle that holds an icon, at the start of a `ListRow`. The tile is decoration
 * (`aria-hidden`): the row beside it carries the name.
 */
const meta = {
  title: 'ui/IconTile',
  component: IconTile,
  tags: ['autodocs'],
  args: { children: <StoryGlyph /> },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every tile looks the same: the row's title says what it is. */
export const Default: Story = {};
