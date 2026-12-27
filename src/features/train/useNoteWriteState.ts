// Writing a note on an exercise or a set (#964). A note changes no set, so the Log button is not held for it.
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';

interface Inputs {
  store: WritableStore;
  date: string | null;
  refetch: () => void;
  setSaveError: (message: string | null) => void;
}

export function useNoteWriteState({ store, date, refetch, setSaveError }: Inputs) {
  /** `shown` is the note as the page showed it; true when it was written. */
  return async (exercise: string, set: number | null, note: string, shown: string): Promise<boolean> => {
    if (!date) return false;
    setSaveError(null);
    try {
      await store.setNote(await store.defaultAthlete(), date, exercise, set, note, shown);
      return true;
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
      if (e instanceof StaleLogError) refetch();
      return false;
    }
  };
}
