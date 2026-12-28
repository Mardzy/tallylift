import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';
import { ListedExercise } from './ListedExercise';
import { strings } from './strings';
import { groupRows } from './superset';
import { SupersetGroup } from './SupersetGroup';
import { useTrainContext } from './TrainContext';

/** Every exercise of the session, the open one expanded and each superset drawn as one group. */
export function ExerciseList() {
  const c = useTrainWorkoutStyles({});
  const rows = useTrainContext(s => s.train.rows);
  return (
    <ol className={c.list} aria-label={strings.exercises}>
      {groupRows(rows).map(group =>
        group.superset ? (
          <SupersetGroup key={group.key} letter={group.superset} rows={group.rows} Item={ListedExercise} />
        ) : (
          <ListedExercise key={group.key} row={group.rows[0]!} />
        ),
      )}
    </ol>
  );
}
