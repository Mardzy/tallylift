import { Caption1, TableCell, TableRow } from '@fluentui/react-components';
import type * as React from 'react';
import { useResolvedValue } from './useResolvedValue';
import { useTokenTableStyles } from './useTokenTableStyles.styles';

export interface TokenTableRowProps {
  /** What the token is for. Plain text, or a live sample such as a heading in its own type size. */
  role: React.ReactNode;
  /** The token's name, shown in the Token column. */
  name: string;
  /** The CSS value to resolve, such as `tokens.colorNeutralBackground1`. */
  value: string;
  /** Whether to draw a swatch of the value. */
  swatch: boolean;
}

/** One row of a `TokenTable`: the role, the token's name and what it computes to now. */
export function TokenTableRow({ role, name, value, swatch }: TokenTableRowProps) {
  const classes = useTokenTableStyles();
  const { ref, resolved } = useResolvedValue<HTMLSpanElement>(value);
  return (
    <TableRow>
      <TableCell>{role}</TableCell>
      <TableCell>
        <Caption1 className={classes.code}>{name}</Caption1>
      </TableCell>
      <TableCell>
        <span ref={ref} className={classes.value}>
          {swatch && <span className={classes.swatch} aria-hidden="true" />}
          <Caption1 className={classes.code}>{resolved}</Caption1>
        </span>
      </TableCell>
    </TableRow>
  );
}
