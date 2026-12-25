import type * as React from 'react';
import { ExercisePeek } from '../../features/library';
import { ExercisePeekProvider } from '../../shared/exercise-peek';
import { CrashBoundary } from '../crash';
import { useExercisePeekState } from './useExercisePeekState';

/**
 * Lets any screen show an exercise over itself (#739). The exercise opens in a peek, not as a route, so the screen
 * below stays mounted with whatever was typed in it.
 */
export function ExercisePeekHost({ children }: { children: React.ReactNode }) {
  const { store, id, close, api, renderCrashed } = useExercisePeekState();
  return (
    <ExercisePeekProvider value={api}>
      {children}
      {id !== null && (
        <CrashBoundary resetKey={id} fallback={renderCrashed}>
          <ExercisePeek key={id} store={store} id={id} onClose={close} />
        </CrashBoundary>
      )}
    </ExercisePeekProvider>
  );
}
