// Swap or add an exercise during a workout (#967): which one is being changed, what can be picked, and the write to
// that day's plan. The split is not touched.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import type { PlanEditRefusal } from '../../../lib/plan-edit';
import type { WritableStore } from '../../../lib/store/fs-store';
import type { SessionRow } from '../../../lib/types';
import { showToast } from '../../toast';
import { exerciseOptions } from './quickAdd';
import { strings } from './strings';

interface Options {
  store: WritableStore;
  /** The day on screen. */
  date: string | null;
  rows: readonly SessionRow[];
  /** Open the exercise that was just put on the day. */
  onPicked: (id: string) => void;
}

/** `from`: the exercise being swapped, or null when one is being added. */
interface Target {
  from: SessionRow | null;
}

const REFUSED: Record<PlanEditRefusal, string> = {
  no_plan: strings.exercisePick.changed,
  has_sets: strings.exercisePick.hasSets,
  exists: strings.exercisePick.exists,
};

export function useExercisePickState({ store, date, rows, onPicked }: Options) {
  // Kept after closing, so the sheet's words stay while it animates away.
  const [target, setTarget] = React.useState<Target>({ from: null });
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const saving = React.useRef(false);
  const names = useQuery({
    queryKey: ['data', 'exercisePick'],
    queryFn: async () => exerciseOptions(await store.readExerciseNames()),
    enabled: open,
  });
  const options = (names.data ?? []).filter(o => !rows.some(r => r.id === o.id));

  const show = (from: SessionRow | null) => {
    setTarget({ from });
    setValue('');
    setOpen(true);
  };

  const save = async () => {
    const picked = options.find(o => o.id === value);
    if (saving.current || !date || !picked) return;
    saving.current = true;
    setBusy(true);
    try {
      const athlete = await store.defaultAthlete();
      const from = target.from?.id ?? null;
      const logs = await store.readLogs(athlete);
      const result = await store.editPlanExercise(athlete, date, { from, to: picked.id, logs });
      if (result !== 'done') return showToast(REFUSED[result]);
      setOpen(false);
      onPicked(picked.id);
      showToast(
        target.from
          ? strings.exercisePick.swapped({ from: target.from.name, to: picked.name })
          : strings.exercisePick.added(picked.name),
      );
    } catch {
      showToast(strings.exercisePick.notSaved);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return {
    open,
    swapping: target.from,
    options,
    loading: names.isLoading,
    failed: names.isError,
    value,
    onSelect: setValue,
    valid: options.some(o => o.id === value),
    busy,
    swap: (row: SessionRow) => show(row),
    add: () => show(null),
    close: () => setOpen(false),
    onOpenChange: setOpen,
    save,
  };
}
