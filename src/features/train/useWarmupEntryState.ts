// The warm-up entry's form (#971): weight and reps, prefilled from the warm-up being edited or the one before it.
import * as React from 'react';
import { showLoad } from '../../../lib/units';
import { useUnusualConfirm } from '../../shared/unusual-entry';
import { showToast } from '../../toast';
import { digits, isBadEntry, isValidEntry, splitSet, toStoredLoad } from './entry';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';

export function useWarmupEntryState(at: number | 'new') {
  const units = useTrainContext(s => s.units);
  const { row, busy, hold, saveWarmup, removeWarmup, cancelEdit } = useTrainContext(s => s.train);
  const [start = '', startReps] = splitSet(at === 'new' ? row?.warmups?.at(-1) : row?.warmups?.[at]);
  const shownLoad = showLoad(start, units);
  const [load, setLoad] = React.useState(shownLoad);
  const [reps, setReps] = React.useState(digits(startReps));
  const valid = isValidEntry(load, reps);
  const unusual = useUnusualConfirm();
  const submitting = React.useRef(false);

  const submit = async (stored: string) => {
    // A ref, not `busy`: a second Enter before the re-render would still see the old value.
    if (submitting.current) return;
    submitting.current = true;
    const set = `${showLoad(stored, units)} × ${reps.trim()}`;
    try {
      if (await saveWarmup(at, stored, reps.trim()))
        showToast(at === 'new' ? strings.warmupSaved(set) : strings.warmupUpdated(set));
    } finally {
      submitting.current = false;
    }
  };
  const ask = () => {
    const stored = toStoredLoad(load, shownLoad, start, units);
    const set = `${showLoad(stored, units)} × ${reps.trim()}`;
    unusual.guard({ storedLoad: stored, reps, set }, () => void submit(stored));
  };
  const del = async () => {
    if (at !== 'new' && (await removeWarmup(at))) showToast(strings.warmupDeleted);
  };

  return {
    units,
    load,
    reps,
    setLoad,
    setReps,
    valid,
    wrong: isBadEntry(load, reps),
    busy,
    disabled: !valid || busy || hold,
    held: busy || hold,
    unusual,
    onEnter: () => {
      if (valid && !busy && !hold) ask();
    },
    onSubmit: ask,
    onDelete: () => void del(),
    cancel: cancelEdit,
  };
}
