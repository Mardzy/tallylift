import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useExerciseStyles } from './useExerciseStyles.styles';

/** Join the open exercise with the next one, or take it out of its superset: today's plan only (#971). */
export function SupersetActions({ row }: { row: SessionRow }) {
  const styles = useExerciseStyles({});
  const past = useTrainContext(s => s.past);
  const rows = useTrainContext(s => s.train.rows);
  const busy = useTrainContext(s => s.train.busy || s.train.hold);
  const setSuperset = useTrainContext(s => s.train.setSuperset);
  const link = React.useCallback(() => void setSuperset('link'), [setSuperset]);
  const unlink = React.useCallback(() => void setSuperset('unlink'), [setSuperset]);
  // An exercise with no planned sets (Quick add) is not on the plan, so it can't carry the tag.
  const next = rows[rows.findIndex(r => r.id === row.id) + 1];
  const canLink = !!row.goals.length && !!next?.goals.length && (!row.superset || row.superset !== next.superset);
  if (past || (!canLink && !row.superset)) return null;
  return (
    <div className={styles.superset}>
      {canLink && (
        <Button appearance="subtle" disabled={busy} onClick={link}>
          {strings.supersetWithNext}
        </Button>
      )}
      {row.superset && (
        <Button appearance="subtle" disabled={busy} onClick={unlink}>
          {strings.supersetRemove}
        </Button>
      )}
    </div>
  );
}
