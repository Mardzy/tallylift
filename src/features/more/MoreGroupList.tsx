import { IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { MoreGlyph } from './MoreGlyph';
import type { MoreGroup } from './moreItems';
import { strings } from './strings';

export interface MoreGroupListProps {
  group: MoreGroup;
  mirrored: boolean;
}

/** One group of the More screen: its heading and a row for each item. */
export function MoreGroupList({ group, mirrored }: MoreGroupListProps) {
  return (
    <ListGroup header={<SectionHeader>{strings.groups[group.id]}</SectionHeader>}>
      {group.items.map(item => (
        <ListRow
          key={item.id}
          href={item.href}
          title={strings.items[item.id].title}
          secondary={strings.items[item.id].secondary}
          tile={
            <IconTile color={item.tile}>
              <MoreGlyph id={item.id} />
            </IconTile>
          }
          mirrored={mirrored}
        />
      ))}
    </ListGroup>
  );
}
