// Add activity: a run, a spin class, a hockey game, logged for today in the day's `## Cardio`. Every await and store
// call of the screen.
import { useEventCallback } from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { formatActivity, rememberedActivities, type RememberedActivity } from '../../../lib/cardio';
import { todayIso } from '../../../lib/dates';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { showToast } from '../../toast';
import { activityOf, activityProblems, EMPTY_FORM, type ActivityForm, type ActivityProblem } from './activity';
import { strings } from './strings';

export interface AddActivityOptions {
  store: WritableStore;
  /** Where Back goes. */
  back: string | null;
}

const TODAY = '#/today';
const text = strings.addActivity;

export function useAddActivityState({ store, back }: AddActivityOptions) {
  const mirrored = useSettingsStore(s => s.leftHanded);
  const client = useQueryClient();
  // The names used before, read from the logs' own Cardio lines. Starts with `data`, so a save reads them again.
  const names = useQuery({
    queryKey: ['data', 'rememberedActivities'],
    queryFn: async () => rememberedActivities(await store.readLogs(await store.defaultAthlete())),
  });
  const [form, setForm] = React.useState<ActivityForm>(EMPTY_FORM);
  const [problems, setProblems] = React.useState<ActivityProblem[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const saving = React.useRef(false);

  const set = (field: keyof ActivityForm) => (_: unknown, d: { value: string }) => {
    setForm(f => ({ ...f, [field]: d.value }));
    setProblems(p => p.filter(x => x !== field));
  };
  const onName = useEventCallback(set('name'));
  const onMinutes = useEventCallback(set('minutes'));
  const onCalories = useEventCallback(set('calories'));
  const onNote = useEventCallback(set('note'));
  const onPick = useEventCallback((a: RememberedActivity) => {
    setForm(f => ({
      ...f,
      name: a.name,
      minutes: String(a.minutes),
      calories: a.calories === null ? '' : String(a.calories),
    }));
    setProblems([]);
    setError(null);
  });
  const save = useEventCallback(async () => {
    if (saving.current) return;
    const found = activityProblems(form);
    setProblems(found);
    if (found.length) return setError(null);
    setError(null);
    saving.current = true;
    setBusy(true);
    try {
      const activity = activityOf(form);
      formatActivity(activity); // refuses a name the coach would read differently, before anything is written
      await store.appendActivity(await store.defaultAthlete(), todayIso(), activity);
      await client.invalidateQueries({ queryKey: ['data'] });
      showToast(text.saved(activity.name));
      location.hash = TODAY;
    } catch (e) {
      setError(strings.notSaved(e instanceof Error ? e.message : String(e)));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  });

  return {
    form,
    remembered: names.data ?? [],
    problems,
    error,
    busy,
    mirrored,
    back: back ?? TODAY,
    onName,
    onMinutes,
    onCalories,
    onNote,
    onPick,
    onSave: () => void save(),
  };
}

export type AddActivityState = ReturnType<typeof useAddActivityState>;
