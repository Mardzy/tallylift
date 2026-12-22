import { DestinationGlyph } from './DestinationGlyph';
import { NavLink } from './NavLink';
import { DESTINATIONS } from './navModel';
import { strings } from './strings';
import { useShellContext } from './shellContext';
import { useNavStyles } from './useNavStyles.styles';

/** From 600 to 1023 px: Train, Results and More down the side, on the right in left-handed mode. */
export function NavRail({ className }: { className?: string }) {
  const tab = useShellContext(s => s.tab);
  const leftHanded = useShellContext(s => s.leftHanded);
  const onTrain = useShellContext(s => s.onTrain);
  const classes = useNavStyles({ mirrored: leftHanded, className });
  return (
    <nav aria-label={strings.navLabel} className={classes.rail}>
      {DESTINATIONS.map(d => (
        <NavLink
          key={d.tab}
          href={d.href}
          label={strings.destinations[d.tab]}
          glyph={<DestinationGlyph tab={d.tab} />}
          layout="rail"
          current={tab === d.tab}
          {...(d.tab === 'today' ? { onClick: onTrain } : {})}
        />
      ))}
    </nav>
  );
}
