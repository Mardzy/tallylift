import { moreStrings, MoreGlyph, type MoreGroup, type MoreItemId } from '../../features/more';
import { SectionHeader } from '../../ui';
import { NavLink } from './NavLink';
import { useNavStyles } from './useNavStyles.styles';

export interface SidebarGroupProps {
  group: MoreGroup;
  current: MoreItemId | null;
}

/** One group of More's rows in the sidebar, under its heading. */
export function SidebarGroup({ group, current }: SidebarGroupProps) {
  const classes = useNavStyles({ mirrored: false });
  return (
    <li>
      <SectionHeader>{moreStrings.groups[group.id]}</SectionHeader>
      <ul className={classes.list}>
        {group.items.map(item => (
          <li key={item.id}>
            <NavLink
              href={item.href}
              label={moreStrings.items[item.id].title}
              glyph={<MoreGlyph id={item.id} />}
              layout="sidebar"
              current={current === item.id}
            />
          </li>
        ))}
      </ul>
    </li>
  );
}
