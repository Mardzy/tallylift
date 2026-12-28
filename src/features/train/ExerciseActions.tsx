import { Body1Strong } from '@fluentui/react-components';
import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { ActionRow, Button } from '../../ui';
import { strings } from './strings';
import { SwapExerciseButton } from './SwapExerciseButton';
import { useTrainContext } from './TrainContext';
import { useExerciseStyles } from './useExerciseStyles.styles';

/** Under the entry: mark the exercise done, or, once it is, reopen it and go on to the next one. */
export function ExerciseActions({ row }: { row: SessionRow }) {
  const styles = useExerciseStyles({});
  const mirrored = useTrainContext(s => s.mirrored);
  const past = useTrainContext(s => s.past);
  const { isRowDone, isManualDone, next, markDone, reopen, open } = useTrainContext(s => s.train);
  const goNext = React.useCallback(() => next && open(next.id), [next, open]);
  if (!isRowDone(row)) {
    return (
      <ActionRow
        className={styles.tight}
        mirrored={mirrored}
        primary={<Button onClick={markDone}>{strings.markDone}</Button>}
        secondary={!past && !row.did?.length && <SwapExerciseButton row={row} />}
      />
    );
  }
  if (!next) {
    return <Body1Strong as="p">{strings.sessionComplete}</Body1Strong>;
  }
  return (
    <ActionRow
      mirrored={mirrored}
      primary={
        <Button appearance="primary" onClick={goNext}>
          {strings.next(next.name)}
        </Button>
      }
      secondary={isManualDone(row) && <Button onClick={reopen}>{strings.reopen}</Button>}
    />
  );
}
