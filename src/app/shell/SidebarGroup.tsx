import { Caption1Strong, CounterBadge } from '@fluentui/react-components';
import * as React from 'react';
import { moreStrings, MoreGlyph, type MoreGroup, type MoreItemId } from '../../features/more';
import { NavLink } from './NavLink';
import { useNavStyles } from './useNavStyles.styles';

export interface SidebarGroupProps {
  group: MoreGroup;
  /** The number beside a row, by item. */
  counts: Partial<Record<MoreItemId, number>>;
  current: MoreItemId[];
}

/** One group of More's rows in the sidebar, under its heading. */
export function SidebarGroup({ group, counts, current }: SidebarGroupProps) {
  const classes = useNavStyles({ mirrored: false });
  const labelId = React.useId();
  // A labelled list, not a heading: the page's own h1 comes first in the document.
  return (
    <li>
      <Caption1Strong id={labelId} className={classes.groupLabel}>
        {moreStrings.groups[group.id]}
      </Caption1Strong>
      <ul className={classes.list} aria-labelledby={labelId}>
        {group.items.map(item => {
          const count = counts[item.id];
          return (
            <li key={item.id}>
              <NavLink
                href={item.href}
                label={moreStrings.items[item.id].title}
                glyph={<MoreGlyph id={item.id} />}
                layout="sidebar"
                current={current.includes(item.id)}
                {...(count
                  ? {
                      badge: (
                        <CounterBadge
                          count={count}
                          color="danger"
                          role="img"
                          aria-label={moreStrings.needsChoice(count)}
                        />
                      ),
                    }
                  : {})}
              />
            </li>
          );
        })}
      </ul>
    </li>
  );
}
