import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';
import { CurrentExercise } from './CurrentExercise';
import { ExerciseRow } from './ExerciseRow';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';

/** Every exercise of the session, the open one expanded. */
export function ExerciseList() {
  const c = useTrainWorkoutStyles({});
  const rows = useTrainContext(s => s.train.rows);
  const current = useTrainContext(s => s.train.row);
  return (
    <ol className={c.list} aria-label={strings.exercises}>
      {rows.map(row =>
        row.id === current?.id ? <CurrentExercise key={row.id} row={row} /> : <ExerciseRow key={row.id} row={row} />,
      )}
    </ol>
  );
}
