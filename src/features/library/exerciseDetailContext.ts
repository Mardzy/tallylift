import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type { ExerciseDetailState } from './useExerciseDetailState';

const ExerciseDetailContext = createContext<ExerciseDetailState | undefined>(undefined);

export const ExerciseDetailProvider = ExerciseDetailContext.Provider;

/** One slice of the exercise detail's state. Throws outside its provider: that is a bug. */
export function useExerciseDetailContext<T>(selector: (value: ExerciseDetailState) => T): T {
  return useContextSelector(ExerciseDetailContext, value => {
    if (!value) throw new Error('wrap the screen in <ExerciseDetailProvider>');
    return selector(value);
  });
}
