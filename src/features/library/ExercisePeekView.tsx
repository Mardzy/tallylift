import * as React from 'react';
import { Peek } from '../../ui';
import { ExerciseConfirm } from './ExerciseConfirm';
import { ExerciseDetailBody } from './ExerciseDetailBody';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { ExerciseEditLink } from './ExerciseEditLink';
import { strings } from './strings';

/** The peek's frame: the exercise's name, Edit and the X, around the shared body. */
export function ExercisePeekView({ onClose }: { onClose: () => void }) {
  const exercise = useExerciseDetailContext(s => s.exercise);
  const mirrored = useExerciseDetailContext(s => s.mirrored);
  const change = React.useCallback((open: boolean) => !open && onClose(), [onClose]);
  return (
    <>
      <Peek
        open
        onOpenChange={change}
        title={exercise?.name ?? strings.title}
        closeLabel={strings.peekClose}
        mirrored={mirrored}
        actions={exercise && <ExerciseEditLink />}
      >
        <ExerciseDetailBody />
      </Peek>
      <ExerciseConfirm />
    </>
  );
}
