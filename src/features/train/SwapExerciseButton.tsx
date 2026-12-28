import * as React from 'react';
import type { SessionRow } from '../../../lib/types';
import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** On an exercise with no sets yet: put another one in its place, for this day only. */
export function SwapExerciseButton({ row }: { row: SessionRow }) {
  const swap = useTrainScreenContext(s => s.exercisePick.swap);
  const open = React.useCallback(() => swap(row), [swap, row]);
  return <Button onClick={open}>{strings.exercisePick.swap}</Button>;
}
