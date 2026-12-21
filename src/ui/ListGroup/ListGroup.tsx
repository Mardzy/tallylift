import type * as React from 'react';
import { useListGroupStyles } from './useListGroupStyles.styles';

export interface ListGroupProps {
  /** Usually a `SectionHeader`, shown above the rows. */
  header?: React.ReactNode;
  /** `ListRow`s. */
  children: React.ReactNode;
  className?: string;
}

/** A surface with a hairline border and rounded corners that holds `ListRow`s. */
export function ListGroup({ header, children, className }: ListGroupProps) {
  const classes = useListGroupStyles({ className });
  return (
    <div className={classes.root}>
      {header}
      <ul className={classes.surface}>{children}</ul>
    </div>
  );
}
