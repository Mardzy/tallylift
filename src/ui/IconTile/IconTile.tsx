import type * as React from 'react';
import type { IconTileColour } from '../tokens';
import { useIconTileStyles } from './useIconTileStyles.styles';

export interface IconTileProps extends Omit<React.ComponentProps<'span'>, 'color'> {
  /** One of the nine tile colours, which name a session or a kind of row; `accent` is the soft circle of a menu row. */
  color: IconTileColour | 'accent';
  /** The icon. The tile is decoration: the row beside it carries the name. */
  children: React.ReactNode;
}

/** A coloured rounded square, or a soft accent circle, that holds an icon at the start of a list row. */
export function IconTile({ color, className, children, ...rest }: IconTileProps) {
  const root = useIconTileStyles({ color, className });
  return (
    <span {...rest} className={root} aria-hidden="true">
      {children}
    </span>
  );
}
