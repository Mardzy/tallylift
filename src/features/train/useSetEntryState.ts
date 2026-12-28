// One set's entry form: the weight and reps being typed, whether they can be saved, and what the store gets (#199).
import * as React from 'react';
import { showLoad } from '../../../lib/units';
import { useUnusualConfirm } from '../../shared/unusual-entry';
import { showToast } from '../../toast';
import { isValidEntry, prefill, toStoredLoad } from './entry';
import { nextEntry } from './superset';
import { strings } from './strings';
import { useTrainContext } from './TrainContext';

export function useSetEntryState() {
  const units = useTrainContext(s => s.units);
  const { row, rows, isRowDone, setIndex, editing, busy, hold, ...train } = useTrainContext(s => s.train);
  const { save, remove, undo, cancelEdit, focusSet, setFocusSet } = train;
  const start = row ? prefill(row, setIndex) : { load: '', reps: '' };
  const shownLoad = showLoad(start.load, units);
  const [load, setLoad] = React.useState(shownLoad);
  const [reps, setReps] = React.useState(start.reps);
  const valid = isValidEntry(load, reps);
  // The entry that replaces a just-saved one takes focus on its Log button (#768). The request is read and consumed on
  // that entry's first mount, so it cannot go stale. The button is disabled for a moment after a save, so focus waits
  // for it, but only while the entry is valid and nothing else has focus: an empty next set, or a field the person
  // has already tapped, ends the request.
  const [button, focusIfAsked] = React.useState<HTMLButtonElement | null>(null);
  const asked = React.useRef(focusSet === `${row?.id}-${setIndex}` && editing === null);
  React.useEffect(() => {
    if (focusSet !== null) setFocusSet(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount only
  }, []);
  const settled = !busy && !hold;
  React.useEffect(() => {
    if (!asked.current || !button) return;
    const idle = !document.activeElement || document.activeElement === document.body;
    if (!valid || !idle) asked.current = false;
    else if (settled) {
      asked.current = false;
      button.focus();
    }
  }, [button, valid, settled]);
  const unusual = useUnusualConfirm();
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
    // Asked before the save: the next set's entry mounts as the save lands and reads it then.
    if (!updating && row) setFocusSet(nextEntry(rows, row, setIndex, isRowDone));
    if (!(await save(stored, reps.trim()))) {
      setFocusSet(null);
      return;
    }
    const takeBack = () => void undo();
    showToast(
      updating ? strings.updated({ n, set }) : strings.saved({ n, set }),
      updating ? undefined : { label: strings.undo, run: takeBack },
    );
  };
  // A weight past 1000 kg or reps past 100 are asked about once; confirmed, the set is saved exactly as typed.
  const ask = () => {
    const storedLoad = toStoredLoad(load, shownLoad, start.load, units);
    unusual.guard({ storedLoad, reps, set: `${showLoad(storedLoad, units)} × ${reps.trim()}` }, () => void submit());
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
    focusIfAsked,
    unusual,
    onEnter: () => {
      if (valid && !busy && !hold) ask();
    },
    onSubmit: ask,
    onDelete: () => void del(),
    cancel: cancelEdit,
  };
}

export type SetEntryState = ReturnType<typeof useSetEntryState>;
