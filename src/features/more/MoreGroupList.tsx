import { CounterBadge } from '@fluentui/react-components';
import { IconTile, ListGroup, ListRow, SectionHeader } from '../../ui';
import { MoreGlyph } from './MoreGlyph';
import type { MoreGroup, MoreItemId } from './moreItems';
import { strings } from './strings';

export interface MoreGroupListProps {
  group: MoreGroup;
  /** The number beside a row, by item. */
  counts: Partial<Record<MoreItemId, number>>;
  mirrored: boolean;
}

/** One group of the More screen: its heading and a row for each item. */
export function MoreGroupList({ group, counts, mirrored }: MoreGroupListProps) {
  return (
    <ListGroup header={<SectionHeader>{strings.groups[group.id]}</SectionHeader>}>
      {group.items.map(item => {
        const count = counts[item.id];
        return (
          <ListRow
            key={item.id}
            href={item.href}
            title={strings.items[item.id].title}
            secondary={count ? strings.needsChoice(count) : strings.items[item.id].secondary}
            trailing={count ? <CounterBadge count={count} color="danger" aria-hidden /> : undefined}
            tile={
              <IconTile color={item.tile}>
                <MoreGlyph id={item.id} />
              </IconTile>
            }
            mirrored={mirrored}
          />
        );
      })}
    </ListGroup>
  );
}
