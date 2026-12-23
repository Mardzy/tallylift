// Quick add: one set on any day. Reads the exercises, holds what is typed and writes the set.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import { showLoad } from '../../../lib/units';
import { markSetLogged } from '../../shared/onboarding';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { isValidEntry, toStoredLoad } from './entry';
import { exerciseOptions, isDay, startExercise } from './quickAdd';
import { strings } from './strings';

export interface QuickAddOptions {
  store: WritableStore;
  /** Called after the set is written, so screens that read by revision read again. */
  onChanged?: (() => void) | undefined;
  /** Where Back goes. */
  back: string | null;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
/** Keeps a second tap just after a save from logging the set twice. */
const COOLDOWN_MS = 400;

export function useQuickAddState({ store, onChanged, back }: QuickAddOptions) {
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  // Starts with `data`, so a write to a log or the exercises reads it again.
  const query = useQuery({
    queryKey: ['data', 'quickAdd'],
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      const [names, logs] = await Promise.all([store.readExerciseNames(), store.readLogs(athlete)]);
      return { options: exerciseOptions(names), planned: logs[todayIso()]?.plan[0]?.exercise };
    },
  });
  const options = query.data?.options ?? [];
  const [day, setDay] = React.useState(todayIso());
  const [picked, setPicked] = React.useState<string | null>(null);
  const [load, setLoad] = React.useState('');
  const [reps, setReps] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [cooling, setCooling] = React.useState(false);
  const saving = React.useRef(false);
  const exercise = picked ?? startExercise(options, query.data?.planned);
  const valid = isDay(day) && day <= todayIso() && exercise !== '' && isValidEntry(load, reps);

  React.useEffect(() => {
    if (!cooling) return;
    const timer = setTimeout(() => setCooling(false), COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [cooling]);

  const save = async () => {
    if (saving.current || cooling || !valid) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    try {
      const stored = toStoredLoad(load, '', '', units);
      await store.appendSet(await store.defaultAthlete(), day, exercise, stored, reps.trim());
      setCooling(true);
      // The weight stays for the next set of the exercise; the reps are typed fresh.
      setReps('');
      onChanged?.();
      markSetLogged();
      const name = options.find(o => o.id === exercise)?.name ?? exercise;
      showToast(
        strings.quickAdd.saved({ exercise: name, set: `${showLoad(stored, units)} × ${reps.trim()}`, date: day }),
      );
    } catch (e) {
      setError(strings.notSaved(message(e)));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const onDay = React.useCallback((_: unknown, data: { value: string }) => setDay(data.value), []);
  const onExercise = React.useCallback((_: unknown, data: { value: string }) => setPicked(data.value), []);

  return {
    status: query.isError ? ('failed' as const) : query.isLoading ? ('loading' as const) : ('ready' as const),
    loadError: query.error?.message ?? null,
    options,
    day,
    onDay,
    exercise,
    onExercise,
    load,
    setLoad,
    reps,
    setReps,
    valid,
    busy,
    cooling,
    error,
    units,
    mirrored,
    back: back ?? '#/more',
    today: todayIso(),
    onSave: () => void save(),
  };
}

export type QuickAddState = ReturnType<typeof useQuickAddState>;
