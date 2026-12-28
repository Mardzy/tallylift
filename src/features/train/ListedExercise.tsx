import type { SessionRow } from '../../../lib/types';
import { CurrentExercise } from './CurrentExercise';
import { ExerciseRow } from './ExerciseRow';
import { useTrainContext } from './TrainContext';

/** One exercise in the list: expanded when it is the open one. */
export function ListedExercise({ row }: { row: SessionRow }) {
  const open = useTrainContext(s => s.train.openId === row.id);
  return open ? <CurrentExercise row={row} /> : <ExerciseRow row={row} />;
}
