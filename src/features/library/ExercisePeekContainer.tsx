import { ExerciseDetailProvider } from './exerciseDetailContext';
import { ExercisePeekView } from './ExercisePeekView';
import { useExerciseDetailState, type ExerciseDetailProps } from './useExerciseDetailState';

/**
 * An exercise opened from a workout (#739): its page in a peek over the screen, so the workout underneath keeps its
 * entry fields and scroll. Closes with the X, a swipe, Escape or Back; Edit leaves for the form, Delete closes it.
 */
export function ExercisePeekContainer(props: Pick<ExerciseDetailProps, 'store' | 'id'> & { onClose: () => void }) {
  const { onClose } = props;
  const state = useExerciseDetailState({ ...props, back: null, embedded: true, peek: { onClose } });
  return (
    <ExerciseDetailProvider value={state}>
      <ExercisePeekView onClose={onClose} />
    </ExerciseDetailProvider>
  );
}
