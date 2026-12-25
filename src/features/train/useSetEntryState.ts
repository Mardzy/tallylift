// One set's entry form: the weight and reps being typed, whether they can be saved, and what the store gets (#199).
import * as React from 'react';
import { showLoad } from '../../../lib/units';
import { showToast } from '../../toast';
import { isValidEntry, prefill, toStoredLoad } from './entry';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';

export function useSetEntryState() {
  const units = useTrainContext(s => s.units);
  const { row, setIndex, editing, busy, hold, save, remove, undo, cancelEdit, focusSet, setFocusSet } = useTrainContext(
    s => s.train,
  );
  const start = row ? prefill(row, setIndex) : { load: '', reps: '' };
  const shownLoad = showLoad(start.load, units);
  const [load, setLoad] = React.useState(shownLoad);
  const [reps, setReps] = React.useState(start.reps);
  const valid = isValidEntry(load, reps);
  // This entry replaces a just-saved one: it asks for focus on its Log button once, on mount (#768).
  const setKey = `${row?.id}-${setIndex}`;
  const focusLog = focusSet === setKey && editing === null;
  const submitting = React.useRef(false);
  const n = setIndex + 1;
  const updating = editing !== null;

  const submit = async () => {
    // A ref, not `busy`: a second Enter before the re-render would still see the old value.
    if (submitting.current) return;
    submitting.current = true;
    try {
      await saveAndToast();
    } finally {
      submitting.current = false;
    }
  };
  const saveAndToast = async () => {
    const stored = toStoredLoad(load, shownLoad, start.load, units);
    const set = `${showLoad(stored, units)} × ${reps.trim()}`;
    if (!(await save(stored, reps.trim()))) return;
    if (!updating) setFocusSet(`${row?.id}-${setIndex + 1}`);
    const takeBack = () => void undo();
    showToast(
      updating ? strings.updated({ n, set }) : strings.saved({ n, set }),
      updating ? undefined : { label: strings.undo, run: takeBack },
    );
  };
  const del = async () => {
    if (await remove()) showToast(strings.deleted(n));
  };

  return {
    units,
    load,
    reps,
    setLoad,
    setReps,
    valid,
    updating,
    n,
    busy,
    hold,
    focusLog,
    consumeFocus: () => setFocusSet(null),
    onEnter: () => {
      if (valid && !busy && !hold) void submit();
    },
    onSubmit: () => void submit(),
    onDelete: () => void del(),
    cancel: cancelEdit,
  };
}

export type SetEntryState = ReturnType<typeof useSetEntryState>;
