// Quick add: one set on any day. Reads the exercises, holds what is typed and writes the set.
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { todayIso } from '../../../lib/dates';
import { SetRejectedError } from '../../../lib/log-set';
import type { WritableStore } from '../../../lib/store/fs-store';
import { showLoad } from '../../../lib/units';
import { markSetLogged } from '../../shared/onboarding';
import { useSettingsStore } from '../../shared/settings';
import { useUnusualConfirm } from '../../shared/unusual-entry';
import { useToday } from '../../shared/useToday';
import { showToast } from '../../toast';
import { isBadEntry, isValidEntry, isZeroReps, toStoredLoad } from './entry';
import { exerciseOptions, fieldProblems, isDay, startExercise } from './quickAdd';
import { strings } from './strings';

export interface QuickAddOptions {
  store: WritableStore;
  /** Where Back goes. */
  back: string | null;
}

/** Words for why a save failed: a refused set by its code, anything else (storage, sync) in general. */
const saveError = (e: unknown) =>
  e instanceof SetRejectedError
    ? e.code === 'reps'
      ? strings.repsAtLeastOne
      : strings.badEntry
    : strings.couldNotSave;
/** Keeps a second tap just after a save from logging the set twice. */
const COOLDOWN_MS = 400;

/** Ends the cooldown after a short wait. */
function useCooldown(cooling: boolean, setCooling: (v: boolean) => void) {
  React.useEffect(() => {
    if (!cooling) return;
    const timer = setTimeout(() => setCooling(false), COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [cooling, setCooling]);
}

/** The exercises to offer and today's planned one. Starts with `data`, so a write to a log or the exercises reads it again. */
function useQuickAddData(store: WritableStore) {
  return useQuery({
    queryKey: ['data', 'quickAdd'],
    queryFn: async () => {
      const athlete = await store.defaultAthlete();
      const [names, logs] = await Promise.all([store.readExerciseNames(), store.readLogs(athlete)]);
      return { options: exerciseOptions(names), planned: logs[todayIso()]?.plan[0]?.exercise };
    },
  });
}

export function useQuickAddState({ store, back }: QuickAddOptions) {
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  const query = useQuickAddData(store);
  const options = query.data?.options ?? [];
  // Until a day is picked, the form follows the date, so a window left open past midnight saves onto the new day.
  const [pickedDay, setDay] = React.useState<string | null>(null);
  const today = useToday();
  const day = pickedDay ?? today;
  const [picked, setPicked] = React.useState<string | null>(null);
  const [load, setLoadValue] = React.useState('');
  const [reps, setRepsValue] = React.useState('');
  // The hint waits until the person has typed something since the last save.
  const [edited, setEdited] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // A failed save's message goes as soon as anything it was about is changed.
  const setLoad = React.useCallback((v: string) => (setLoadValue(v), setEdited(true), setError(null)), []);
  const setReps = React.useCallback((v: string) => (setRepsValue(v), setEdited(true), setError(null)), []);
  const [busy, setBusy] = React.useState(false);
  const [cooling, setCooling] = React.useState(false);
  const saving = React.useRef(false);
  const unusual = useUnusualConfirm();
  const exercise = picked ?? startExercise(options, query.data?.planned);
  const { dayError, exerciseError } = fieldProblems({ day, today, options, exercise });
  const valid =
    isDay(day) && day <= today && exercise !== '' && !exerciseError && isValidEntry(load, reps) && !isZeroReps(reps);

  useCooldown(cooling, setCooling);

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
      setRepsValue('');
      setEdited(false);
      markSetLogged();
      const name = options.find(o => o.id === exercise)?.name ?? exercise;
      showToast(
        strings.quickAdd.saved({ exercise: name, set: `${showLoad(stored, units)} × ${reps.trim()}`, date: day }),
      );
    } catch (e) {
      setError(saveError(e));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const onDay = React.useCallback((_: unknown, data: { value: string }) => (setDay(data.value), setError(null)), []);
  const onExercise = React.useCallback((value: string) => (setPicked(value), setError(null)), []);

  return {
    // A failed re-read keeps the form, and what is typed in it, on what was read before.
    status: query.data ? ('ready' as const) : query.isError ? ('failed' as const) : ('loading' as const),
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
    dayError,
    exerciseError,
    showHint: edited && isBadEntry(load, reps) && !isZeroReps(reps),
    showZeroReps: edited && isZeroReps(reps),
    busy,
    cooling,
    error,
    units,
    mirrored,
    back: back ?? '#/more',
    today,
    unusual,
    // A weight past 1000 kg or reps past 100 are asked about once; confirmed, the set is saved exactly as typed.
    onSave: () => {
      const storedLoad = toStoredLoad(load, '', '', units);
      unusual.guard({ storedLoad, reps, set: `${showLoad(storedLoad, units)} × ${reps.trim()}` }, () => void save());
    },
  };
}

export type QuickAddState = ReturnType<typeof useQuickAddState>;
