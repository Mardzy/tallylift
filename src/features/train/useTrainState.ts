// Train's active workout (#198): which day, which exercise, and the writes to its sets. Composes the progress and
// write hooks; the components only render what it returns (Code rule 5).
import * as React from 'react';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSession, useSessionIndex } from '../../data/hooks';
import { useSetWritesState } from './useSetWritesState';
import { useTrainProgressState } from './useTrainProgressState';

/** `day`: a chosen day. Without it, the active workout. */
export function useTrainState(store: WritableStore, day?: string) {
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
    rows,
    isRowDone: progress.isRowDone,
    open: progress.open,
  });
  // Which set's entry takes focus when it mounts: the next set after a logged one (#768). Set by the entry that saved,
  // cleared by the one that took it, so an entry opened any other way (Next, a tap) never steals focus.
  const [focusSet, setFocusSet] = React.useState<string | null>(null);
  // Marking an exercise done ends its rest.
  const markDone = () => {
    progress.markDone();
    setFocusSet(null);
    writes.rest.stop();
  };
  return {
    date,
    title: session.data?.title ?? '',
    longDate: session.data?.longDate ?? '',
    rows,
    loading: index.isLoading || session.isLoading,
    // Only a read with nothing to show: a failed re-read keeps the day, and a set being typed, on screen.
    error: (index.data ? null : index.error) ?? (session.data ? null : session.error),
    ...progress,
    ...writes,
    markDone,
    focusSet,
    setFocusSet,
  };
}

export type TrainState = ReturnType<typeof useTrainState>;
