import { CurrentExercise } from './CurrentExercise';
import { strings } from './strings';
import { TrainCards } from './TrainCards';
import { TrainRules } from './TrainRules';
import { useTrainContext } from './TrainContext';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** The detail pane from 1024 px: the cards, the open exercise with its entry and rest timer, and the rules. */
export function TrainDetail() {
  const c = useTrainWorkoutStyles({});
  const row = useTrainContext(s => s.train.row);
  return (
    <div className={c.day}>
      <TrainCards />
      {row && (
        <ol className={c.list} aria-label={strings.openExercise}>
          <CurrentExercise key={row.id} row={row} />
        </ol>
      )}
      <TrainRules />
    </div>
  );
}
