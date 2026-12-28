import type * as React from 'react';
import { useIconTileStyles } from './useIconTileStyles.styles';

export interface IconTileProps extends React.ComponentProps<'span'> {
  /** The icon. The tile is decoration: the row beside it carries the name. */
  children: React.ReactNode;
}

/** A soft accent circle that holds an icon, at the start of a list row. */
export function IconTile({ className, children, ...rest }: IconTileProps) {
  const root = useIconTileStyles({ className });
  return (
    <span {...rest} className={root} aria-hidden="true">
      {children}
    </span>
  );
}
