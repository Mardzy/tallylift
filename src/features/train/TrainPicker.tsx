import { AddExerciseButton } from './AddExerciseButton';
import { ExerciseRow } from './ExerciseRow';
import { ExerciseSummary } from './ExerciseSummary';
import { strings } from './strings';
import { groupRows } from './superset';
import { SupersetGroup } from './SupersetGroup';
import { useTrainContext } from './TrainContext';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** The list pane from 1024 px: every exercise on one line, the open one marked; pick one to open it. */
export function TrainPicker() {
  const c = useTrainWorkoutStyles({});
  const rows = useTrainContext(s => s.train.rows);
  return (
    <div className={c.day}>
      <ExerciseSummary />
      <ol className={c.list} aria-label={strings.exercises}>
        {groupRows(rows).map(group =>
          group.superset ? (
            <SupersetGroup key={group.key} letter={group.superset} rows={group.rows} Item={ExerciseRow} />
          ) : (
            <ExerciseRow key={group.key} row={group.rows[0]!} />
          ),
        )}
      </ol>
      <AddExerciseButton />
    </div>
  );
}
