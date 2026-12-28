// Saving and deleting warm-up sets (#971), through the same one-write-at-a-time queue as the working sets.
// No rest, no progress: warm-ups count nowhere.
import type { WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { shownSet } from './entry';

interface Inputs {
  store: WritableStore;
  date: string | null;
  row: SessionRow | undefined;
  endEdit: () => void;
  run: (job: (athlete: string) => Promise<unknown>, after: () => void) => Promise<boolean>;
}

export function useWarmupWritesState({ store, date, row, endEdit, run }: Inputs) {
  /** Save the warm-up being typed (`at` "new"), or the one being edited. */
  const saveWarmup = (at: number | 'new', load: string, reps: string) => {
    if (!date || !row) return Promise.resolve(false);
    const before = at === 'new' ? undefined : shownSet(row.warmups?.[at]);
    return run(
      a =>
        at === 'new'
          ? store.appendWarmup(a, date, row.id, load, reps)
          : store.updateWarmup(a, date, row.id, at, { load, reps }, before),
      endEdit,
    );
  };
  const removeWarmup = (at: number) => {
    if (!date || !row) return Promise.resolve(false);
    return run(a => store.updateWarmup(a, date, row.id, at, null, shownSet(row.warmups?.[at])), endEdit);
  };
  return { saveWarmup, removeWarmup };
}
