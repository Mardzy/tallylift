import * as React from 'react';
import { DestinationGlyph } from './DestinationGlyph';
import { NavLink } from './NavLink';
import { DESTINATIONS } from './navModel';
import { strings } from './strings';
import { useShellContext } from './shellContext';
import { useBarHeight } from './useBarHeight';
import { useNavStyles } from './useNavStyles.styles';

/** Under 600 px: Train, Results and More along the bottom, mirrored in left-handed mode. */
export function NavBar({ className }: { className?: string }) {
  const tab = useShellContext(s => s.tab);
  const leftHanded = useShellContext(s => s.leftHanded);
  const ref = React.useRef<HTMLElement>(null);
  useBarHeight(ref);
  const classes = useNavStyles({ mirrored: leftHanded, className });
  return (
    <nav ref={ref} aria-label={strings.navLabel} className={classes.bar}>
      {DESTINATIONS.map(d => (
        <NavLink
          key={d.tab}
          href={d.href}
          label={strings.destinations[d.tab]}
          glyph={<DestinationGlyph tab={d.tab} />}
          layout="bar"
          current={tab === d.tab}
        />
      ))}
    </nav>
  );
}
