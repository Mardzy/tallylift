// A past day opened from Results (#201): the same state as today's workout, for the day in the link.
import { useQuery } from '@tanstack/react-query';
import type { Activity } from '../../../lib/cardio';
import type { WritableStore } from '../../../lib/store/fs-store';
import { useSettingsStore } from '../../shared/settings';
import { useTrainState } from './useTrainState';

export interface DayViewOptions {
  store: WritableStore;
  /** The day, as `YYYY-MM-DD`. */
  day: string;
}

/** `activities`: a day with activities and no workout (a cardio-only day). */
export type DayMode = 'loading' | 'error' | 'none' | 'workout' | 'activities';

export function useDayViewState({ store, day }: DayViewOptions) {
  const train = useTrainState(store, day);
  const units = useSettingsStore(s => s.units);
  const mirrored = useSettingsStore(s => s.leftHanded);
  // The day's `## Cardio` lines. Starts with `data`, so a save or a delete reads them again.
  const found = useQuery({
    queryKey: ['data', 'dayActivities', day],
    queryFn: async (): Promise<Activity[]> =>
      (await store.readLogs(await store.defaultAthlete()))[day]?.activities ?? [],
  });
  const activities = found.data ?? [];
  let mode: DayMode = 'workout';
  if (train.error ?? found.error) mode = 'error';
  else if (train.loading || found.isLoading) mode = 'loading';
  else if (!train.date) mode = activities.length ? 'activities' : 'none';
  return { mode, day, train, activities, units, mirrored, store, past: true };
}

export type DayViewState = ReturnType<typeof useDayViewState>;
