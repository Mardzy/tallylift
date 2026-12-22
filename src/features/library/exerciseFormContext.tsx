import { createContext, useContextSelector } from '@fluentui/react-context-selector';
import type * as React from 'react';
import { useExerciseFormState, type ExerciseFormOptions, type ExerciseFormState } from './useExerciseFormState';

const ExerciseFormContext = createContext<ExerciseFormState | undefined>(undefined);

/** One slice of the exercise form's state. Throws outside its provider: that is a bug. */
export function useExerciseFormContext<T>(selector: (state: ExerciseFormState) => T): T {
  return useContextSelector(ExerciseFormContext, value => {
    if (!value) throw new Error('wrap the screen in <ExerciseFormProvider>');
    return selector(value);
  });
}

export function ExerciseFormProvider({ children, ...options }: ExerciseFormOptions & { children: React.ReactNode }) {
  const state = useExerciseFormState(options);
  return <ExerciseFormContext.Provider value={state}>{children}</ExerciseFormContext.Provider>;
}
