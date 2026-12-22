import { Body1, Caption1 } from '@fluentui/react-components';
import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { showSet } from '../../../lib/units';
import { Button } from '../../ui';
import { strings } from './strings';
import { useExerciseStyles } from './useExerciseStyles.styles';
import { useTrainContext } from './TrainContext';

const short = (set: string) => set.replace(/ × /g, '×');

/** An exercise that is not open: its name and progress on one line; tap to open it. */
export function ExerciseRow({ row }: { row: SessionRow }) {
  // Only from 1024 px does the list show the open exercise as a row; then it is marked.
  const selected = useTrainContext(s => s.train.row?.id === row.id);
  const c = useExerciseStyles({ collapsed: true, current: selected });
  const units = useTrainContext(s => s.units);
  const { isRowDone, open } = useTrainContext(s => s.train);
  const done = isRowDone(row);
  const openRow = React.useCallback(() => open(row.id), [open, row.id]);
  const logged = (row.did ?? []).map(d => short(showSet(d, units))).join(' · ');
  return (
    <li className={c.root} aria-current={selected ? 'step' : undefined}>
      <Button appearance="subtle" className={c.rowButton} onClick={openRow}>
        {done ? (
          <span className={c.success} role="img" aria-label={strings.done}>
            {strings.tick}
          </span>
        ) : (
          <span className={c.circle} />
        )}
        <Body1 className={c.rowName}>{row.name}</Body1>
        <Caption1 className={c.muted}>
          {done ? logged || strings.done : strings.progress({ logged: row.did?.length ?? 0, goals: row.goals.length })}
        </Caption1>
      </Button>
    </li>
  );
}
