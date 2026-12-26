import type { Meta, StoryObj } from '@storybook/react-vite';
import { StoryGlyph } from '../../../.storybook/StoryGlyph';
import { IconTile } from '../IconTile';
import { ListRow } from '../ListRow';
import { SectionHeader } from '../SectionHeader';
import { ListGroup } from '.';

/**
 * A surface (`colorNeutralCardBackground`) with a 1 px hairline border and 12 px rounded corners that holds `ListRow`s.
 * Flat: no shadow. Used on More, Settings, Splits, Exercises, Results and Profile.
 */
const text = { first: 'First row', second: 'Second row', detail: 'Some detail', group: 'Group', count: '3' };

const meta = {
  title: 'ui/ListGroup',
  component: ListGroup,
  tags: ['autodocs'],
  args: {
    children: [
      <ListRow key="a" title={text.first} trailing={text.count} />,
      <ListRow key="b" title={text.second} secondary={text.detail} href="#" />,
    ],
  },
} satisfies Meta<typeof ListGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const WithHeader: Story = {
  args: { header: <SectionHeader level={3}>{text.group}</SectionHeader> },
};

export const WithTiles: Story = {
  args: {
    header: <SectionHeader level={3}>{text.group}</SectionHeader>,
    children: [
      <ListRow
        key="a"
        title={text.first}
        secondary={text.detail}
        href="#"
        tile={
          <IconTile color="blue">
            <StoryGlyph />
          </IconTile>
        }
      />,
      <ListRow
        key="b"
        title={text.second}
        href="#"
        tile={
          <IconTile color="green">
            <StoryGlyph />
          </IconTile>
        }
      />,
    ],
  },
};
