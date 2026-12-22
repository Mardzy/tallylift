import { ExerciseDetailProvider } from './exerciseDetailContext';
import { ExerciseDetailScreen } from './ExerciseDetailScreen';
import { useExerciseDetailState, type ExerciseDetailProps } from './useExerciseDetailState';

/** Builds the exercise detail's state and hands it to the screen. */
export function ExerciseDetailContainer(props: ExerciseDetailProps) {
  const state = useExerciseDetailState(props);
  return (
    <ExerciseDetailProvider value={state}>
      <ExerciseDetailScreen />
    </ExerciseDetailProvider>
  );
}
