import { useMoreCounts, useMoreGroups } from '../../features/more';
import { DestinationGlyph } from './DestinationGlyph';
import { NavLink } from './NavLink';
import { sidebarDestinations } from './navModel';
import { SidebarGroup } from './SidebarGroup';
import { strings } from './strings';
import { useShellContext } from './shellContext';
import { useNavStyles } from './useNavStyles.styles';

const DESTINATIONS = sidebarDestinations();

/** From 1024 px: Train and Results, then every More row under its group. There is no More item. */
export function NavSidebar({ className }: { className?: string }) {
  const tab = useShellContext(s => s.tab);
  const leftHanded = useShellContext(s => s.leftHanded);
  const currentMore = useShellContext(s => s.currentMore);
  const onTrain = useShellContext(s => s.onTrain);
  const groups = useMoreGroups();
  const counts = useMoreCounts();
  const classes = useNavStyles({ mirrored: leftHanded, className });
  return (
    <nav aria-label={strings.navLabel} className={classes.sidebar}>
      <ul className={classes.list}>
        {DESTINATIONS.map(d => (
          <li key={d.tab}>
            <NavLink
              href={d.href}
              label={strings.destinations[d.tab]}
              glyph={<DestinationGlyph tab={d.tab} />}
              layout="sidebar"
              current={tab === d.tab}
              {...(d.tab === 'today' ? { onClick: onTrain } : {})}
            />
          </li>
        ))}
        {groups.map(group => (
          <SidebarGroup key={group.id} group={group} counts={counts} current={currentMore} />
        ))}
      </ul>
    </nav>
  );
}
