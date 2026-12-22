import { Caption1 } from '@fluentui/react-components';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';
import { useTrainWorkoutStyles } from './useTrainWorkoutStyles.styles';

/** The warm-up note and how many exercises are done. */
export function ExerciseSummary() {
  const c = useTrainWorkoutStyles({});
  const { rows, doneCount } = useTrainContext(s => s.train);
  return (
    <div className={c.summary}>
      <Caption1>{strings.warmup}</Caption1>
      <Caption1>{strings.doneCount({ done: doneCount, total: rows.length })}</Caption1>
    </div>
  );
}
