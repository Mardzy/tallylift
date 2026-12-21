import type * as React from 'react';
import { breakpointLarge } from '../tokens';
import { useListDetailStyles } from './useListDetailStyles.styles';
import { useMediaQuery } from './useMediaQuery';

export interface ListDetailProps {
  list: React.ReactNode;
  detail: React.ReactNode;
  /** Under 1024 px: show the detail (true) or the list (false). From 1024 px both always show. */
  showDetail: boolean;
  /** Left-handed mode: the list sits on the right. */
  mirrored?: boolean;
  className?: string;
}

/** A list and its detail: one at a time on a phone, side by side on a laptop. */
export function ListDetail({ list, detail, showDetail, mirrored = false, className }: ListDetailProps) {
  const wide = useMediaQuery(`(min-width: ${breakpointLarge})`);
  const classes = useListDetailStyles({ mirrored, className });
  return (
    <div className={classes.root}>
      {(wide || !showDetail) && <div className={classes.list}>{list}</div>}
      {(wide || showDetail) && <div className={classes.detail}>{detail}</div>}
    </div>
  );
}
