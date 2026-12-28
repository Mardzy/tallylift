import * as React from 'react';
import { Badge, Caption1, Caption1Strong, Subtitle2 } from '@fluentui/react-components';
import type { SessionRow } from '../../../lib/types';
import { useExercisePeek } from '../../shared/exercise-peek';
import { Button } from '../../ui';
import { ExerciseActions } from './ExerciseActions';
import { ExerciseNote } from './ExerciseNote';
import { PlusIcon } from './PlusIcon';
import { SetEntry } from './SetEntry';
import { SetTable } from './SetTable';
import { SupersetActions } from './SupersetActions';
import { strings } from './strings';
import { useExerciseStyles } from './useExerciseStyles.styles';
import { useRevealOpened } from './useRevealOpened';
import { useTrainContext } from './TrainContext';
import { WarmupEntry } from './WarmupEntry';

/** The exercise being done: its sets, the entry for the next one, and what to do when it is finished. */
export function CurrentExercise({ row }: { row: SessionRow }) {
  const c = useExerciseStyles({ current: true });
  const done = useTrainContext(s => s.train.isRowDone(row));
  const editing = useTrainContext(s => s.train.editing);
  const at = useTrainContext(s => s.train.setIndex);
  const logged = row.did?.length ?? 0;
  const warmup = useTrainContext(s => s.train.warmup);
  const tracksWarmups = useTrainContext(s => s.warmups);
  const startWarmup = useTrainContext(s => s.train.startWarmup);
  const addWarmup = React.useCallback(() => startWarmup('new'), [startWarmup]);
  const ref = useRevealOpened<HTMLLIElement>(row.id, useTrainContext(s => s.train.revealing) === row.id);
  // A button, not a link: on Android a link's node text is its URL, so the screen reader said "Barbell%20Back%20Squat".
  // It opens in a peek over the workout (#739), so what was typed in the entry fields stays.
  const peek = useExercisePeek();
  const openDetails = React.useCallback(() => peek.open(row.id), [peek, row.id]);
  return (
    <li ref={ref} className={c.root} aria-current="step">
      {done ? (
        <Caption1Strong className={c.success}>{strings.doneTag}</Caption1Strong>
      ) : (
        <Caption1Strong>{strings.now}</Caption1Strong>
      )}
      <div className={c.head}>
        <Subtitle2 as="h2" className={c.name}>
          {row.name}
        </Subtitle2>
        {row.kit && <Caption1 className={c.muted}>{row.kit}</Caption1>}
        {row.side && (
          <Badge appearance="filled" shape="circular">
            {row.side}
          </Badge>
        )}
        <Button appearance="subtle" onClick={openDetails} aria-label={strings.detailsFor(row.name)}>
          {strings.details}
        </Button>
        <Caption1 className={c.muted}>{done ? '✓' : strings.progress({ logged, goals: row.goals.length })}</Caption1>
        {tracksWarmups && warmup === null && (
          <Button appearance="subtle" icon={<PlusIcon />} onClick={addWarmup} aria-label={strings.warmupAdd}>
            {strings.warmupShort}
          </Button>
        )}
      </div>
      <div className={c.body}>
        <SetTable row={row} />
        {warmup === null ? (
          <SetEntry key={`${row.id}-${at}-${editing !== null}-${row.did?.[at] ?? ''}`} className={c.entry} />
        ) : (
          <WarmupEntry key={`${row.id}-${warmup}`} at={warmup} className={c.entry} />
        )}
      </div>
      <ExerciseNote row={row} />
      <ExerciseActions row={row} />
      <SupersetActions row={row} />
    </li>
  );
}
