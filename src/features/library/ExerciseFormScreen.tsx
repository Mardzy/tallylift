import { ExerciseFormBody } from './ExerciseFormBody';
import { ExerciseFormProvider } from './exerciseFormContext';
import type { ExerciseFormOptions } from './useExerciseFormState';

/** Add exercise at #/exercises/new and Edit exercise at #/exercises/:id/edit. Back and Cancel go up one level. */
export function ExerciseFormScreen(options: ExerciseFormOptions) {
  return (
    <ExerciseFormProvider {...options}>
      <ExerciseFormBody />
    </ExerciseFormProvider>
  );
}
