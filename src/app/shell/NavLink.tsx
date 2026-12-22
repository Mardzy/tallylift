import { Link } from '@fluentui/react-components';
import type * as React from 'react';
import type { NavLayout } from './navModel';
import { useNavLinkStyles } from './useNavLinkStyles.styles';

export interface NavLinkProps {
  href: string;
  label: string;
  /** An icon, drawn at the start of the link or above its label. */
  glyph: React.ReactNode;
  layout: NavLayout;
  /** The screen shown belongs to this link: it is marked, and announced as the current page. */
  current: boolean;
  /** A count at the end of a sidebar link, such as the files that need a choice. */
  badge?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

/** One link of the bottom bar, the rail or the sidebar. */
export function NavLink({ href, label, glyph, layout, current, badge, onClick, className }: NavLinkProps) {
  const classes = useNavLinkStyles({ layout, current, className });
  return (
    <Link href={href} className={classes.root} aria-current={current ? 'page' : undefined} onClick={onClick}>
      <span className={classes.glyph}>{glyph}</span>
      {label}
      {badge !== undefined && <span className={classes.badge}>{badge}</span>}
    </Link>
  );
}
