import * as React from 'react';
import type { ExercisePeekApi } from '../../shared/exercise-peek';
import { useStore } from '../storeContext';

/** Which exercise is showing in the peek (#739), or none. A move to another page closes it. */
export function useExercisePeekState() {
  const store = useStore();
  const [id, setId] = React.useState<string | null>(null);
  const close = React.useCallback(() => setId(null), []);
  const api = React.useMemo<ExercisePeekApi>(() => ({ open: setId }), []);
  React.useEffect(() => {
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, [close]);
  return { store, id, close, api };
}
