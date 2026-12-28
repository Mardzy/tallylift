import { AddExerciseButton } from './AddExerciseButton';
import { ExerciseList } from './ExerciseList';
import { ExerciseSummary } from './ExerciseSummary';
import { TrainCards } from './TrainCards';
import { TrainRules } from './TrainRules';

/** The workout in one column (under 1024 px): the cards, then the exercises with the open one expanded, then the rules. */
export function TrainStack() {
  return (
    <>
      <TrainCards />
      <ExerciseSummary />
      <ExerciseList />
      <AddExerciseButton />
      <TrainRules />
    </>
  );
}
