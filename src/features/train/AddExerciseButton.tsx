import { Button } from '../../ui';
import { strings } from './strings';
import { useTrainScreenContext } from './TrainContext';

/** Under the exercises: put one more on this day. */
export function AddExerciseButton() {
  const add = useTrainScreenContext(s => s.exercisePick.add);
  return <Button onClick={add}>{strings.exercisePick.add}</Button>;
}
