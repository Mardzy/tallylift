import { Caption1Strong } from '@fluentui/react-components';
import type * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { strings } from './strings';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** The exercises of one superset, bracketed under its name (#971). */
export function SupersetGroup({
  letter,
  rows,
  Item,
}: {
  letter: string;
  rows: SessionRow[];
  /** How one exercise is drawn in this list. */
  Item: React.ComponentType<{ row: SessionRow }>;
}) {
  const c = useTrainWorkoutStyles({});
  return (
    <li className={c.superset}>
      <Caption1Strong className={c.supersetName}>{strings.superset(letter)}</Caption1Strong>
      <ol className={c.list} aria-label={strings.superset(letter)}>
        {rows.map(row => (
          <Item key={row.id} row={row} />
        ))}
      </ol>
    </li>
  );
}
