// Saving, deleting and undoing a set, one write at a time (#198). Every await and store call of the screen.
import * as React from 'react';
import { StaleLogError, type WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { markSetLogged } from '../../shared/onboarding';
import { shownSet } from './entry';
import { useRestTimer } from './restTimer';
import { useLastLogged } from './useLastLogged';
import { useNoteWriteState } from './useNoteWriteState';
import { useSaveHold } from './useSaveHold';
import { useSupersetWritesState } from './useSupersetWritesState';
import { useWarmupWritesState } from './useWarmupWritesState';

interface Inputs {
  store: WritableStore;
  date: string | null;
  row: SessionRow | undefined;
  setIndex: number;
  editing: number | null;
  /** The day as read now; a save is held until this changes. */
  shown: object | undefined;
  refetch: () => void;
  select: (id: string) => void;
  endEdit: () => void;
  rows: SessionRow[];
  isRowDone: (row: SessionRow) => boolean;
  open: (id: string) => void;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function useSetWritesState(i: Inputs) {
  const { store, date, row, setIndex, editing, shown, refetch } = i;
  const rest = useRestTimer(date);
  const saving = React.useRef(false);
  const [busy, setBusy] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const { lastLogged, current, remember } = useLastLogged(date);
  const { hold, holdUntilRead } = useSaveHold(shown);

  const saveNote = useNoteWriteState({ store, date, refetch, setSaveError });

  const run = async (
    job: (athlete: string) => Promise<unknown>,
    after: () => void,
    opts: { exercise?: string; ignoreHold?: boolean } = {},
  ) => {
    // A double tap must not log two sets: ignore taps while saving, and keep the button off for a moment after.
    if (!date || !row || saving.current || (hold && !opts.ignoreHold)) return false;
    saving.current = true;
    i.select(opts.exercise ?? row.id);
    setBusy(true);
    setSaveError(null);
    try {
      await job(await store.defaultAthlete());
      after();
      holdUntilRead();
      markSetLogged();
      return true;
    } catch (e) {
      setSaveError(message(e));
      // The set was changed elsewhere (the coach, another device): show the day as it is now.
      if (e instanceof StaleLogError) refetch();
      return false;
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const warmups = useWarmupWritesState({ store, date, row, endEdit: i.endEdit, run });

  const supersets = useSupersetWritesState({ ...i, run });

  const save = (load: string, reps: string) => {
    if (!date || !row) return Promise.resolve(false);
    const exercise = row.id;
    const at = setIndex;
    const updating = editing !== null;
    const before = shownSet(row.did?.[at]);
    return run(
      a =>
        updating
          ? store.updateSet(a, date, exercise, at, { load, reps }, before)
          : store.appendSet(a, date, exercise, load, reps),
      () => {
        i.endEdit();
        if (updating) return;
        remember({ date, exercise, index: at, load, reps });
        // The rest runs while goals remain; in a superset, only once the round is over.
        if (supersets.turnAfter(exercise) ?? at + 1 < row.goals.length) rest.start();
        else rest.stop();
      },
    );
  };

  const remove = () => {
    if (!date || !row) return Promise.resolve(false);
    const at = setIndex;
    return run(
      a => store.updateSet(a, date, row.id, at, null, shownSet(row.did?.[at])),
      () => i.endEdit(),
    );
  };

  const undo = () => {
    const last = current();
    if (!last) return Promise.resolve(false);
    const { exercise, index, load, reps } = last;
    return run(
      a => store.updateSet(a, last.date, exercise, index, null, { load, reps }),
      () => {
        remember(null);
        rest.stop();
      },
      { exercise, ignoreHold: true },
    );
  };

  return { busy, hold, saveError, lastLogged, rest, save, saveNote, remove, ...warmups, ...supersets, undo };
}
