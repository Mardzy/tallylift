import { DestinationGlyph } from './DestinationGlyph';
import { NavLink } from './NavLink';
import { DESTINATIONS } from './navModel';
import { strings } from './strings';
import { useShellContext } from './shellContext';
import { useNavStyles } from './useNavStyles.styles';

/** Under 600 px: Train, Results and More along the bottom, mirrored in left-handed mode. */
export function NavBar({ className }: { className?: string }) {
  const tab = useShellContext(s => s.tab);
  const leftHanded = useShellContext(s => s.leftHanded);
  const onTrain = useShellContext(s => s.onTrain);
  const classes = useNavStyles({ mirrored: leftHanded, className });
  return (
    <nav aria-label={strings.navLabel} className={classes.bar}>
      {DESTINATIONS.map(d => (
        <NavLink
          key={d.tab}
          href={d.href}
          label={strings.destinations[d.tab]}
          glyph={<DestinationGlyph tab={d.tab} />}
          layout="bar"
          current={tab === d.tab}
          {...(d.tab === 'today' ? { onClick: onTrain } : {})}
        />
      ))}
    </nav>
  );
}
