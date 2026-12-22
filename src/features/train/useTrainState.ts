// Train's active workout (#198): which day, which exercise, and the writes to its sets. Composes the progress and
// write hooks; the components only render what it returns (Code rule 5).
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSession, useSessionIndex } from '../../data/hooks';
import { useSetWritesState } from './useSetWritesState';
import { useTrainProgressState } from './useTrainProgressState';

/** `day`: a chosen day. Without it, the active workout. */
export function useTrainState(store: WritableStore, day?: string, onChanged?: () => void) {
  const index = useSessionIndex();
  const dates = index.data?.dates ?? [];
  const date = day ? (dates.includes(day) ? day : null) : (index.data?.initialDate ?? null);
  const session = useSession(date);
  const rows = session.data?.rows ?? [];
  const progress = useTrainProgressState(date, rows);
  const writes = useSetWritesState({
    store,
    date,
    row: progress.row,
    setIndex: progress.setIndex,
    editing: progress.editing,
    shown: session.data,
    refetch: session.refetch,
    select: progress.select,
    endEdit: progress.cancelEdit,
    onChanged,
  });
  // Marking an exercise done ends its rest.
  const markDone = () => {
    progress.markDone();
    writes.rest.stop();
  };
  return {
    date,
    title: session.data?.title ?? '',
    longDate: session.data?.longDate ?? '',
    setCount: session.data?.setCount ?? 2,
    rows,
    loading: index.isLoading || session.isLoading,
    error: index.error ?? session.error,
    ...progress,
    ...writes,
    markDone,
  };
}

export type TrainState = ReturnType<typeof useTrainState>;
